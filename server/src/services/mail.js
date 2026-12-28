// The two ways an e-mail leaves the server: straight over SMTP, or through the AWS queue (SQS FIFO → Lambda → SES, infra/mail.tf).
import nodemailer from 'nodemailer';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { config } from '../config.js';
import { vnd } from './money.js';
import { viDate, weekday } from './time.js';

let transport;
export const smtpSend = (mail) => {
  transport ??= nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    ...(config.smtp.user ? { auth: { user: config.smtp.user, pass: config.smtp.pass } } : {}),
  });
  return transport.sendMail(mail);
};

let client;
const sqs = () =>
  (client ??= new SQSClient({
    region: config.mailQueue.region,
    credentials: { accessKeyId: config.mailQueue.accessKeyId, secretAccessKey: config.mailQueue.secretAccessKey },
    requestHandler: { connectionTimeout: 3000, requestTimeout: 5000 },
  }));

/** What the customer reads after the deposit. booking: the public shape of 05-bookings.md. */
export function depositMail(booking, to) {
  const { id, makeup, shoot, extras } = booking;
  const lines = [
    `Chào ${booking.customer.name},`,
    '',
    `GradStudio đã nhận ${vnd(booking.deposit)} tiền cọc. Lịch chụp của bạn đã được giữ.`,
    '',
    `Booking: ${id}`,
    `Gói: ${booking.package.name}`,
    `Ngày: ${weekday(booking.date)} ${viDate(booking.date)}`,
  ];
  if (makeup) lines.push(`Makeup: ${makeup.start}–${makeup.end} với ${makeup.staffName}`);
  lines.push(`Chụp: ${shoot.start}–${shoot.end} với ${shoot.staffName}, ${shoot.roomName}`);
  lines.push(`Còn lại: ${vnd(booking.remaining)}, trả sau khi bạn chọn ảnh`);
  if (extras.length) lines.push(`Dịch vụ thêm chưa gồm trong giá: ${extras.map((x) => x.name).join(', ')}`);
  lines.push('', 'Cảm ơn bạn đã chọn GradStudio.');
  return { to, subject: `Đã nhận cọc, lịch chụp ${id} ngày ${viDate(booking.date)}`, text: lines.join('\n') };
}

/**
 * Sends the deposit e-mail. Call it only after the payment's transaction has committed, and do not wait for it:
 * it never throws, so a mail problem cannot undo or slow down a payment.
 * key: the payment's gatewayRef. The FIFO queue drops a second message with the same key for 5 minutes.
 */
export async function sendDepositMail(mail, bookingId, key) {
  try {
    if (config.mailQueue) {
      await sqs().send(
        new SendMessageCommand({
          QueueUrl: config.mailQueue.url,
          MessageBody: JSON.stringify(mail),
          MessageGroupId: bookingId, // one booking's failing e-mail does not hold up the others
          MessageDeduplicationId: key,
        }),
      );
    } else if (config.smtp.host) await smtpSend({ from: config.smtp.from, ...mail });
  } catch (e) {
    console.error(`E-mail cọc ${bookingId} chưa gửi được: ${e.message}`);
  }
}
