// Reads one deposit e-mail from the queue and sends it with SES. The AWS SDK comes with the Lambda runtime.
// An error is thrown on purpose: SQS then gives the message back, and after 3 tries moves it to the dead-letter queue.
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2'

const ses = new SESv2Client()
const utf8 = (Data) => ({ Data, Charset: 'UTF-8' })

export async function handler(event) {
  for (const record of event.Records) {
    const { to, subject, text } = JSON.parse(record.body)
    const { MessageId } = await ses.send(
      new SendEmailCommand({
        FromEmailAddress: `GradStudio <${process.env.MAIL_FROM}>`,
        Destination: { ToAddresses: [to] },
        Content: { Simple: { Subject: utf8(subject), Body: { Text: utf8(text) } } },
      }),
    )
    // No address in the log: it is personal data.
    console.log(`sent ${record.messageId} as ${MessageId}`)
  }
}
