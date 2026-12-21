/**
 * Central company configuration.
 *
 * Only facts supplied by the company appear here. Anything not yet supplied
 * (address, phone numbers, certifications, history, manufacturing capacity,
 * product specifications) is deliberately left as an editable placeholder.
 * Live values (contact e-mail, phone, address, signatory) are edited by an
 * Admin under Settings and stored in the database; the values below are the
 * fallbacks used until that is done.
 */

export const companyConfig = {
  legalName: "GURUPREET AGROTECH PRIVATE LIMITED",
  shortName: "Gurupreet Agrotech",
  tagline: "Authorized product sales, verified before they happen.",
  /** The About/Mission/Values copy is starter text awaiting company approval. */
  contentIsDraft: true,
  placeholders: {
    email: "Contact e-mail to be added by the company",
    phone: "Phone number to be added by the company",
    address: "Registered office address to be added by the company",
  },
  about: {
    intro:
      "Gurupreet Agrotech Private Limited supplies agricultural products through a network of customers and dealers. To keep every sale of a company product accountable, we run an online authorization system: proposed sales are submitted, reviewed and approved before they are treated as authorized.",
    overview:
      "This platform brings the company's product catalogue, dealer registration and sale approvals into one place, so customers always know where a request stands and the company always has a complete record of what was approved, by whom and when.",
    mission:
      "To make agricultural products available to growers through accountable, transparent and well-documented sales channels.",
    vision:
      "A trusted agribusiness where every authorized sale can be verified by the customer, the dealer and the company.",
    values: [
      {
        title: "Accountability",
        text: "Every approval, rejection and request for information is recorded with who decided and when.",
      },
      {
        title: "Transparency",
        text: "Customers can follow each request from submission to decision and read the reviewer's comments.",
      },
      {
        title: "Integrity",
        text: "A sale is authorized only after it has been reviewed. No document is issued for an unapproved request.",
      },
      {
        title: "Simplicity",
        text: "The process is designed so that ordinary business users can complete it without training.",
      },
    ],
    approach: [
      "Register once with your business details.",
      "Submit each proposed sale with its bill or quotation.",
      "The company reviews and responds in the portal.",
      "Approved sales receive a verifiable authorization certificate.",
    ],
  },
} as const;

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Products" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
  { href: "/faq", label: "FAQ" },
] as const;

export const BUSINESS_TYPES = [
  "Dealer",
  "Distributor",
  "Retailer",
  "Wholesaler",
  "Agri input shop",
  "Farmer producer organisation",
  "Cooperative society",
  "Other",
] as const;

export const UNIT_OPTIONS = [
  "kg",
  "g",
  "quintal",
  "tonne",
  "litre",
  "ml",
  "bag",
  "packet",
  "bottle",
  "box",
  "piece",
] as const;

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export const faqs: { category: string; items: { q: string; a: string }[] }[] = [
  {
    category: "Products",
    items: [
      {
        q: "Where can I see which products are covered?",
        a: "The Products page lists every active product in the company catalogue. Only products listed there can be selected when you submit a sale authorization request.",
      },
      {
        q: "Can I request authorization for a product that is not listed?",
        a: "No. Requests can only be raised for products in the official catalogue. If you believe a product is missing, please contact the company through the Contact page.",
      },
    ],
  },
  {
    category: "Registration and account access",
    items: [
      {
        q: "Who can register?",
        a: "Customers and dealers who intend to sell company products. Registration asks for your contact and business details, including GSTIN if you have one.",
      },
      {
        q: "How do I sign in?",
        a: "Use the e-mail address and password you registered with. After several failed attempts sign-in is temporarily paused to protect your account.",
      },
      {
        q: "I cannot sign in. What should I do?",
        a: "Wait a few minutes and try again. If your account has been deactivated, or you have forgotten your password, contact the company through the Contact page so that an administrator can help.",
      },
      {
        q: "Can I register as an administrator?",
        a: "No. Administrator accounts are created only by the company, by invitation.",
      },
    ],
  },
  {
    category: "Sale authorization",
    items: [
      {
        q: "Why do I need authorization before selling?",
        a: "The company wants every sale of its products to be reviewed in advance. A sale is treated as authorized only once its request has been approved in this portal.",
      },
      {
        q: "What information is needed in a request?",
        a: "The product and quantity, your proposed selling price, buyer name and location, the expected sale date, and a supporting bill, invoice or quotation.",
      },
      {
        q: "Can I change a request after it is approved?",
        a: "No. An approved request cannot be edited. If the product, quantity or price changes, submit a new request.",
      },
    ],
  },
  {
    category: "The approval process",
    items: [
      {
        q: "What happens after I submit?",
        a: "Your request receives a unique reference number and goes to the company for review. You will see its status in your dashboard and receive a notification when it changes.",
      },
      {
        q: "What does 'Additional information required' mean?",
        a: "The reviewer needs something more before deciding. Their message is shown on the request. You can update the permitted fields, attach more documents and resubmit.",
      },
      {
        q: "How do I know a sale is authorized?",
        a: "Approved requests produce an authorization certificate with a unique number and QR code. Anyone can check that number on the public Verify page.",
      },
    ],
  },
  {
    category: "Documents",
    items: [
      {
        q: "Which documents can I upload?",
        a: "PDF, JPG, JPEG and PNG files, up to the size limit shown on the upload screen. You may attach several files, such as a bill, invoice, quotation and other supporting papers.",
      },
      {
        q: "Who can see my documents?",
        a: "Only you and authorized company administrators. Uploaded files are stored privately and are never available through a public link, and the public Verify page never shows them.",
      },
    ],
  },
];
