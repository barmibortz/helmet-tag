# HelmetTag

A static, client-side website for putting emergency contact details on a helmet NFC sticker.

## Run and publish

Open `index.html` to try the setup form and preview. The form writes links to the separate, standalone `scan.html` page, which contains only the emergency details and does not load the setup page's assets. Deploy both files to any static HTTPS host before writing tags: NFC writing requires a secure browser context, and the URL on each tag must point to the deployed site.

On supported Android phones and browsers, choose **Write to NFC tag** and hold the sticker near the phone. Other devices can copy the generated link and write it as a URL/URI record with an NFC tag-writing app. iOS Safari does not provide website NFC writing.

## Scanning and privacy

The tag contains a standard HTTPS URI record pointing to `scan.html`, so phones that can read NFC URL tags can open the profile in their browser when online. The profile fields appear as readable URL-fragment parameters (for example, `#name=Alex&emergencyContact=Jamie&emergencyPhone=...`) and are decoded on the device; this site does not send them to a server. The readable URL is not encrypted: anyone who scans, photographs, or copies the tag can read the details, so only include information you are comfortable sharing publicly. The profile depends on the scanner page remaining available at the same address.

The URL includes the profile data, so its size depends on the details entered and the site URL. Common NTAG213 stickers have about 144 bytes of user memory, NTAG215 about 504 bytes, and NTAG216 about 888 bytes. The displayed estimate includes a small allowance for NDEF record overhead; check the tag's actual capacity and test it after writing.
