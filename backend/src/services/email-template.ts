import { readFileSync } from 'node:fs';

export function codeMessage(title: string, instruction: string, code: string, minutes = 10, link?: string) {
  const footer = `This code expires in ${minutes} minutes. If you didn't request this, you can ignore this email.`;
  const asset = import.meta.url.includes('/dist/') ? '../../../assets/' : '../../assets/';
  return {
    text: `${title}\n\n${instruction}\n${code}${link ? `\n\nVerify your email: ${link}` : ''}\n\n${footer}`,
    attachments: [{ filename: 'threadtile-carousel.png', contentId: 'threadtile-art', content: readFileSync(new URL(`${asset}threadtile-carousel.png`, import.meta.url)) }],
    html: `<table role="presentation" width="100%" bgcolor="#eef2f8"><tr><td align="center" style="padding:24px 10px;font-family:Arial,sans-serif">
      <table role="presentation" width="100%" style="max-width:480px;background:#101825;border-radius:18px;color:#f2f6ff"><tr><td align="center" style="padding:28px 20px;text-align:center">
      <img src="cid:threadtile-art" width="120" alt="ThreadTile" style="display:block;margin:auto"><p style="color:#9fc7ff;letter-spacing:2px">THREADTILE</p>
      <h1 style="font-size:24px">${title}</h1><p>${instruction}</p><p style="font:bold ${code.length > 8 ? '16' : '32'}px monospace;color:#b5d4ff">${code}</p>
      ${link ? `<p>Or verify in your browser:</p><a href="${link}" style="display:inline-block;background:#a7cbff;color:#10243f;padding:14px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Verify my email</a>` : ''}
      <p style="font-size:13px;line-height:1.5;color:#bcc7d7;margin-top:24px">${footer}</p></td></tr></table></td></tr></table>`,
  };
}
