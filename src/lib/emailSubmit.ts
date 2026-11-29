interface EmailSubmission {
  template: 'rsvp' | 'wishes';
  subject: string;
  fields: Record<string, string | number>;
}

const EMAILJS_ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';

export async function sendEmailSubmission({ template, subject, fields }: EmailSubmission): Promise<void> {
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId =
    template === 'rsvp'
      ? import.meta.env.VITE_EMAILJS_RSVP_TEMPLATE_ID
      : import.meta.env.VITE_EMAILJS_WISHES_TEMPLATE_ID;

  if (!publicKey || !serviceId || !templateId) {
    throw new Error('Email delivery is not configured yet. Please try again later.');
  }

  let response: Response;

  try {
    response = await fetch(EMAILJS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          subject,
          ...fields,
        },
      }),
    });
  } catch {
    throw new Error(
      'Your message could not be sent. Please check your connection and try again.',
    );
  }

  if (!response.ok) {
    const message = (await response.text().catch(() => ''))?.trim();
    throw new Error(message || 'Your message could not be sent. Please try again.');
  }
}
