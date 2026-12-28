const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

export function contactEmail(message) {
  const name = escape(message.name);
  const email = escape(message.email);
  const subject = escape(message.subject);
  const body = escape(message.message).replace(/\r?\n/g, '<br>');
  const reply = escape(
    'mailto:' + message.email + '?subject=' + encodeURIComponent('Re: ' + message.subject),
  );
  return {
    subject: 'Portfolio contact: ' + message.subject,
    text:
      'Name: ' +
      message.name +
      '\nEmail: ' +
      message.email +
      '\nSubject: ' +
      message.subject +
      '\n\n' +
      message.message,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f2f2f2;font-family:Arial,sans-serif;color:#171717;padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:auto;background:white;border:1px solid #dedede;border-radius:12px;overflow:hidden">
        <tr><td style="background:#171717;color:#fff;padding:28px"><p style="margin:0 0 10px;font-size:13px;color:#ccc">SATYAPRAKASH · PORTFOLIO</p><h1 style="font-size:25px;margin:0">New contact message</h1></td></tr>
        <tr><td style="padding:28px"><p style="margin:0 0 8px;font-size:13px;color:#666">FROM</p><p style="margin:0;font-size:18px;font-weight:bold">${name}</p><p style="margin:6px 0 24px;color:#555;overflow-wrap:anywhere">${email}</p>
        <p style="font-size:13px;color:#666;margin:0 0 8px">SUBJECT</p><h2 style="font-size:20px;margin:0 0 20px;overflow-wrap:anywhere">${subject}</h2>
        <div style="background:#f5f5f5;border-left:3px solid #171717;padding:18px;font-size:16px;line-height:1.65;overflow-wrap:anywhere">${body}</div>
        <p style="margin:24px 0 4px"><a href="${reply}" style="display:inline-block;background:#171717;color:white;text-decoration:none;border-radius:6px;padding:13px 20px;font-weight:bold">Reply to sender</a></p></td></tr>
        <tr><td style="border-top:1px solid #ddd;padding:18px 28px;color:#666;font-size:12px">Sent from your portfolio contact form. The original message is also stored in your admin inbox.</td></tr>
      </table></body></html>`,
  };
}
