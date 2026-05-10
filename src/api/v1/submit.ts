import { Router, Request, Response } from 'express';
import nodemailer from 'nodemailer';
import log from '../../utils/logger';

const uniqueId = Date.now().toString().slice(-6);

const transporter = nodemailer.createTransport({
    host: process.env.PORTFOLIO_MAIL_HOST,
    port: parseInt(process.env.PORTFOLIO_MAIL_PORT || '587'),
    secure: process.env.PORTFOLIO_MAIL_PORT === '465', // true pour 465, false pour les autres
    auth: {
        user: process.env.PORTFOLIO_MAIL_USER,
        pass: process.env.PORTFOLIO_MAIL_PASS
    }
});

function formatMail(html: string, formData: any): string {
    const placeholders: Record<string, string> = {
        name: formData.name || 'N/A',
        email: formData.email || 'N/A',
        subject: formData.subject || 'N/A',
        message: formData.message || 'N/A',
        date: new Date().toLocaleString()
    };

    return html.replace(/{{(\w+)}}/g, (match, key) => placeholders[key] || match);
}

async function sendMailSafely(options: nodemailer.SendMailOptions, type: string) {
    try {
        const info = await transporter.sendMail(options);
        log({ level: 'info', message: `Email ${type} sent: ${info.messageId}` });
        return true;
    } catch (error: any) {
        log({ level: 'error', message: `Error sending ${type} email: ${error.message}` });
        return false;
    }
}

const router: Router = Router();

router.post('/', async (req: Request, res: Response) => {
    try {
        const formData = req.body;
        const formId = formData.form_id || '';
        const data = req.app.get('data');
        
        const formDir = data?.forms?.[formId];
        const formSchema = formDir?.['index.json'];

        if (!formSchema) {
            return res.status(404).json({ ok: false, message: 'Form not found' });
        }

        // Validation des champs
        for (const field of formSchema.fields) {
            if (field.required && !formData[field.name]) {
                return res.status(400).json({ ok: false, message: `Field ${field.name} is required` });
            }
        }

        const emailTasks = [];

        // Notification (Admin)
        if (formSchema.email?.notif?.enabled) {
            emailTasks.push(sendMailSafely({
                from: formSchema.email.notif.from,
                to: formSchema.email.notif.to,
                replyTo: formData.email || undefined,
                subject: `[${formId.toUpperCase()}] ${formSchema.email.notif.subject} (${uniqueId})`,
                html: formatMail(formDir[formSchema.email.notif.html], formData),
                messageId: `<${uniqueId}.${Date.now()}@noamroger.fr>`,
            }, 'notification'));
        }

        // Confirmation (Utilisateur)
        if (formSchema.email?.confirm?.enabled && formData.email) {
            emailTasks.push(sendMailSafely({
                from: formSchema.email.confirm.from,
                to: formData.email,
                subject: formSchema.email.confirm.subject + ` (${uniqueId})`,
                html: formatMail(formDir[formSchema.email.confirm.html], formData),
                messageId: `<${uniqueId}.${Date.now()}@noamroger.fr>`,
            }, 'confirmation'));
        }

        // On attend que tous les emails soient traités (ou échouent) avant de répondre
        await Promise.all(emailTasks);

        res.json({ ok: true, message: 'Form submission processed' });

    } catch (error: any) {
        log({ level: 'error', message: `Route error: ${error.message}` });
        res.status(500).json({ ok: false, message: 'Internal server error' });
    }
});

export default router;