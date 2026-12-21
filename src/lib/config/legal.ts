/**
 * STARTER legal text. This is draft material for the company and its legal
 * adviser to review and replace (Admin → Settings → Legal pages). It makes no
 * official legal commitments.
 */
export const defaultLegal = {
  privacy: {
    title: "Privacy Policy",
    body: `DRAFT — This starter text must be reviewed and approved by the company before it is relied upon.

1. Information we collect
When you register we collect your name, e-mail address, mobile number, business details (business name, type, optional GSTIN and address). When you submit a sale authorization request we collect the sale details you enter and any documents you upload. We also keep technical records such as sign-in times.

2. How we use it
We use this information to operate your account, review and decide sale authorization requests, notify you of decisions, issue and verify authorization certificates, and keep an audit record of decisions.

3. Who can see it
Your information and documents are visible to you and to authorized company administrators. Uploaded documents are stored privately and are never published. The public verification page shows only the product, validity and dates of an authorization, never personal or customer details.

4. Retention
Records of requests and decisions are kept for as long as the company needs them for its business and legal purposes. [Company to specify the retention period.]

5. Your choices
You can update your profile in the portal. To ask about your data, contact the company using the details on the Contact page.

6. Changes
This policy may be updated. [Company to add effective date and legal entity details.]`,
  },
  terms: {
    title: "Terms and Conditions",
    body: `DRAFT — This starter text must be reviewed and approved by the company before it is relied upon.

1. Purpose of the portal
This portal lets registered customers and dealers submit proposed sales of company products for the company's review and approval.

2. Accounts
You must provide accurate information and keep your sign-in details confidential. You are responsible for activity under your account. Administrator accounts are created by the company only.

3. Authorization requests
A sale is authorized only when its request shows the status "Approved" and an authorization certificate has been issued. A request that is pending, rejected or awaiting information is not an authorization. The company may approve, reject or ask for more information at its discretion.

4. Changes after approval
An approved request cannot be edited. If the product, quantity or price changes, a new request must be submitted.

5. Accuracy of information
You confirm that information and documents you submit are accurate and genuine. The company may reject or withdraw an authorization based on inaccurate information. [Company to specify.]

6. Certificates and verification
Each approved request has a unique authorization number that anyone can check on the public verification page. Validity may be limited to a period set by the company.

7. Governing law and disputes
[Company to specify governing law, jurisdiction and dispute process.]

8. Changes
These terms may be updated. [Company to add effective date.]`,
  },
} as const;
