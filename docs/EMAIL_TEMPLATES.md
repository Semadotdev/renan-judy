# Themed Email Templates

RSVP replies and private Wishes postcards are sent with EmailJS through the REST endpoint used in
`src/lib/emailSubmit.ts`. Public wishes go only to Firestore. EmailJS stores the recipient and HTML
template in its dashboard; the app only sends the public key, service ID, template ID, and template
parameters.

## EmailJS setup

1. Create an EmailJS account and add your Gmail service under **Email Services**.
2. Copy the **Service ID**.
3. Create two templates under **Email Templates**:
   - `rsvp` — paste the RSVP HTML below; set **To Email** to `jiroluismanalo24@gmail.com`.
   - `wishes` — paste the Wishes HTML below; set **To Email** to `jiroluismanalo24@gmail.com` and **Subject** to `Private wish from {{name}} — {{from}}`.
4. Copy each **Template ID**.
5. Copy the **Public Key** from **Account → API Keys**.
6. Copy `.env.example` to `.env.local` and fill in all four `VITE_EMAILJS_*` values.
7. Restart the dev server (or rebuild) so Vite picks up the new variables.

The public key and IDs are safe to expose in the client bundle; EmailJS rate-limits sends (free tier
is 1 request per second). No new npm dependency is needed.

## RSVP template

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{subject}}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#E5DED2;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#E5DED2;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#FBF7F4;border:1px solid #A39382;">
            <tr>
              <td style="padding:40px 32px 24px;text-align:center;">
                <p style="margin:0 0 18px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:4px;text-transform:uppercase;color:#685D54;">The wedding of</p>
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:34px;line-height:1.15;color:#232323;">Judy Castillo</p>
                <p style="margin:8px 0;font-family:'Cormorant Garamond',Georgia,serif;font-size:22px;line-height:1;color:#A39382;">&amp;</p>
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:34px;line-height:1.15;color:#232323;">Renan Tipactipac</p>
                <p style="margin:22px auto 0;width:64px;border-top:1px solid #A39382;font-size:0;line-height:0;">&nbsp;</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 8px;text-align:center;">
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:26px;color:#232323;">A reply has arrived</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 40px 36px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #A39382;">
                  <tr><td style="padding:18px 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Name</td></tr>
                  <tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#232323;">{{name}}</td></tr>
                  <tr><td style="padding:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Attending</td></tr>
                  <tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#232323;">{{attending}}</td></tr>
                  <tr><td style="padding:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Guests</td></tr>
                  <tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#232323;">{{guests}}</td></tr>
                  <tr><td style="padding:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Message</td></tr>
                  <tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#232323;">{{message}}</td></tr>
                  <tr><td style="padding:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Submitted at</td></tr>
                  <tr><td style="padding:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#685D54;">{{submitted_at}}</td></tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px;text-align:center;background-color:#E5DED2;">
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:18px;color:#685D54;">With love, Judy &amp; Renan</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
```

## Wishes template

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{subject}}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#E5DED2;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#E5DED2;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#FBF7F4;border:1px solid #A39382;">
            <tr>
              <td style="padding:40px 32px 24px;text-align:center;">
                <p style="margin:0 0 18px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:4px;text-transform:uppercase;color:#685D54;">The wedding of</p>
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:34px;line-height:1.15;color:#232323;">Judy Castillo</p>
                <p style="margin:8px 0;font-family:'Cormorant Garamond',Georgia,serif;font-size:22px;line-height:1;color:#A39382;">&amp;</p>
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:34px;line-height:1.15;color:#232323;">Renan Tipactipac</p>
                <p style="margin:22px auto 0;width:64px;border-top:1px solid #A39382;font-size:0;line-height:0;">&nbsp;</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 8px;text-align:center;">
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:26px;color:#232323;">A postcard for you</p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 40px 36px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #A39382;">
                  <tr><td style="padding:18px 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Name</td></tr>
                  <tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#232323;">{{name}}</td></tr>
                  <tr><td style="padding:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">From</td></tr>
                  <tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#232323;">{{from}}</td></tr>
                  <tr><td style="padding:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Postcard</td></tr>
                  <tr><td style="padding:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#232323;">{{postcard}}</td></tr>
                  <tr><td style="padding:0 0 6px;font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#685D54;">Submitted at</td></tr>
                  <tr><td style="padding:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#685D54;">{{submitted_at}}</td></tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px;text-align:center;background-color:#E5DED2;">
                <p style="margin:0;font-family:'Cormorant Garamond',Georgia,serif;font-size:18px;color:#685D54;">With love, Judy &amp; Renan</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
```
