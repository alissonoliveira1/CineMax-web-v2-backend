// server.ts (ou index.ts)
import express, { Request, Response, NextFunction } from 'express';
import { authAdmin } from "../firebaseAdmin";
import sgMail from "@sendgrid/mail";
import dotenv from "dotenv";
import cors from "cors";
import { DecodedIdToken } from "firebase-admin/lib/auth/token-verifier";

dotenv.config();

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

const app = express();
app.use(express.json());

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

async function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.replace('Bearer ', '');

  if (!token) return res.status(401).json({ error: 'Token não fornecido' });

  try {
    const decodedToken = await authAdmin.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
}
app.get('/profile', authenticateToken, (req: AuthRequest, res: Response) => {
  res.json({
    message: 'Acesso autorizado',
    user: req.user,
  });
});

app.post('/logout', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    await authAdmin.revokeRefreshTokens(req.user!.uid);
    res.json({ message: 'Logout realizado com sucesso' });
  } catch (error) {
    console.error('Erro ao revogar tokens:', error);
    res.status(500).json({ error: 'Erro ao deslogar' });
  }
});

app.post("/sign-up", async (req, res) => {
  const { email, password } = req.body;

  if (!email) return res.status(400).json({ error: "Email é obrigatório" });
  if (!password) return res.status(400).json({ error: "Senha é obrigatória" });

  try {
    const userRecord = await authAdmin.createUser({ email, password });

   
    const token = await authAdmin.createCustomToken(userRecord.uid);

    res.status(200).json({
      message: "Usuário criado com sucesso",
      user: {
        email: userRecord.email,
        uid: userRecord.uid,
        emailVerified: userRecord.emailVerified,
      },
      token,
    });
  } catch (error) {
    console.error("Erro ao criar usuário:", error);
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

app.post("/send-login-link", async (req, res) => {
  const { email } = req.body;

  if (!email) return res.status(400).json({ error: "Email é obrigatório" });

  const actionCodeSettings = {
    url: "http://localhost:5173/app/home",
    handleCodeInApp: true,
  };

  try {
 
    const link = await authAdmin.generateSignInWithEmailLink(
      email,
      actionCodeSettings
    );

    
    const msg = {
      to: email,
      from: {
        name: "CineMax",
        email: "cinemaxbr1@gmail.com",
      }, 
      subject: "Link para login no seu app",
      templateId: `d-df72988422ad4325801b8244463dc3b0`,
      dynamic_template_data: {
        login_link: link, 
      },
    };

   
    await sgMail.send(msg);

    res.status(200).json({ message: "Email enviado com sucesso" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao enviar email" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
