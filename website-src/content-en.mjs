const mail = 'mailto:info@promyra.ae?subject=Ayla%20pilot%20request';

export default {
  ui: {
    skip: 'Skip to content',
    menu: 'Main menu',
    switch: 'العربية',
    nav: { home: 'Home', features: 'Features', faq: 'FAQ', contact: 'Contact' },
    legalTitle: 'Legal',
    contactTitle: 'Contact',
    legal: { privacy: 'Privacy Policy', terms: 'Terms of Service', dpa: 'Data Processing Agreement', aup: 'Acceptable Use Policy', refunds: 'Cancellation & Refunds' },
    footAbout: 'Ayla is a product of Promyra Digital Solutions, United Arab Emirates: an AI secretary for business websites and WhatsApp.',
    rights: 'All rights reserved.',
    updated: 'Last updated',
  },
  pages: {
    home: {
      layout: 'free',
      title: 'AI secretary for your website and WhatsApp',
      desc: 'Ayla answers your visitors in Arabic and English, qualifies leads, books meetings, hands customers to your team and helps you follow every case until it is closed.',
      html: `<main id="main">
<section class="hero"><div class="wrap">
<div>
<span class="pill">Pilot programme: onboarding a limited number of businesses</span>
<h1>Your AI secretary, from the first question to the closed case</h1>
<p>Ayla answers visitors on your website and WhatsApp in Arabic and English, learns from your own pages, collects the details of serious leads, books meetings, and hands the customer to your team with everything it learned. Your team follows up, and nothing gets lost.</p>
<div class="actions"><a class="btn" href="${mail}">Request a pilot</a><a class="btn ghost" href="/en/features/">See how it works</a></div>
</div>
<img src="/assets/ayla-logo-256.png" width="256" height="256" alt="Ayla">
</div></section>

<section class="block"><div class="wrap">
<h2>One complete cycle, not just a chatbot</h2>
<p class="lead">Most chat widgets stop at answering. Ayla works the whole cycle a good secretary would.</p>
<ol class="steps">
<li><b>Welcome and explain</b><span>Explains your business, services and terms using your own website content.</span></li>
<li><b>Understand the need</b><span>Asks the right questions in the chat and collects name, contact details and requirements.</span></li>
<li><b>Offer meeting times</b><span>Shows free times from your working hours and reserves the one the customer picks.</span></li>
<li><b>Hand over to a person</b><span>Tells your team immediately by WhatsApp and email, with a reference number and a summary.</span></li>
<li><b>Follow up</b><span>Your team replies, saves notes and meetings, and gets reminders so nothing is forgotten.</span></li>
<li><b>Close with a note</b><span>The case is closed with your note. The customer's details stay in your system for next time.</span></li>
</ol>
</div></section>

<section class="block alt"><div class="wrap">
<h2>Built for real businesses</h2>
<p class="lead">Practical features that matter when a real customer is waiting.</p>
<div class="grid">
<div class="card"><h3>Grounded in your content</h3><p>Ayla answers from your own pages, prices and instructions. When it does not know, it says so and brings in your team instead of guessing.</p></div>
<div class="card"><h3>Arabic and English</h3><p>Replies in the language the customer writes in, on the website chat and on WhatsApp.</p></div>
<div class="card"><h3>Reply from your phone</h3><p>Alerts reach your WhatsApp with a reference number. Reply with that number and your message goes straight to the customer, on WhatsApp or in the website chat.</p></div>
<div class="card"><h3>Cases, calendar and reminders</h3><p>Notes, meetings, calls and agreements per case, a calendar, and email reminders for your team and your customer.</p></div>
<div class="card"><h3>You stay in control</h3><p>Set instructions and tone, test answers in a playground before publishing, choose which pages show the chat, and set working hours and days off.</p></div>
<div class="card"><h3>Private by design</h3><p>Opt-out handling, configurable retention, erasure on request and an audit trail for administrative actions. <a href="/en/privacy/">Read our privacy policy</a>.</p></div>
</div>
</div></section>

<section class="block"><div class="wrap">
<div class="note"><b>What Ayla does not do:</b> it does not take payments, it does not give legal, medical or financial advice, and it never pretends to be a person. When a customer needs a human, it says so and hands the conversation over.</div>
</div></section>

<section class="block"><div class="wrap">
<div class="cta">
<h2>Try Ayla on your business</h2>
<p>We are onboarding a small number of businesses to a pilot. Tell us about yours and we will set up a conversation.</p>
<div class="actions"><a class="btn" href="${mail}">Request a pilot</a><a class="btn ghost" href="/en/faq/">Read the FAQ</a></div>
</div>
</div></section>
</main>`,
    },

    features: {
      layout: 'free',
      title: 'Features',
      desc: 'What Ayla does: website chat and WhatsApp, answers from your content, lead forms, meeting booking, human handover, case follow-up and full control for your team.',
      html: `<main id="main" class="page"><div class="wrap">
<div class="doc">
<h1>What Ayla does</h1>
<p class="meta">Everything below is part of the product today.</p>

<h2>Website chat and WhatsApp</h2>
<p>A chat window on your WordPress website, and optionally your own WhatsApp Business number. Both reach the same assistant and the same team. WhatsApp is optional and off until you switch it on.</p>

<h2>Answers from your own content</h2>
<p>Ayla reads the public pages of your website, your services, products and prices you publish, and the instructions you write. It answers from these facts and does not invent details. When something is not in your content, it says so and offers to bring in your team.</p>

<h2>Lead capture inside the chat</h2>
<p>For services that need details (a website, an app, a campaign and so on), Ayla shows short forms in the chat, then asks for contact details, and the lead goes to your team as soon as it is qualified.</p>

<h2>Meetings from your working hours</h2>
<p>You set your working hours and days off. Ayla offers free days and times, reserves the one the customer picks, and your team confirms it by email. One customer cannot take the time of another.</p>

<h2>Human handover that reaches you</h2>
<ul>
<li>When a customer asks for a person, or Ayla cannot help, the case moves to your team.</li>
<li>Alerts appear in your WordPress admin, arrive by email, and can be sent to WhatsApp numbers of your team.</li>
<li>Each alert carries a reference number and a short summary of what the customer wants.</li>
<li>One authorised team number can reply to the customer straight from WhatsApp: <b>#129 your reply</b>. The customer receives it on WhatsApp or in the website chat.</li>
<li>Short commands in Arabic or English: schedule a meeting, confirm it, close the case with a note, or hand it back to Ayla.</li>
</ul>

<h2>Follow every case to the end</h2>
<ul>
<li>A list of customers waiting for a person, and a list of closed cases.</li>
<li>Notes, meetings, calls, agreements and tasks on each case.</li>
<li>A calendar (day, week, month) with overdue items.</li>
<li>Email reminders to your team and to the customer before a meeting.</li>
<li>When a closed customer writes again, Ayla knows the previous case and its note.</li>
</ul>

<h2>You control the assistant</h2>
<ul>
<li>Instructions for tone, rules, knowledge and workflow, at the level of one business, a group or a category.</li>
<li>A playground to test answers before they go live, with drafts and published versions.</li>
<li>Choose which pages show the chat.</li>
<li>Daily cost and plan limits, with a clear view of usage.</li>
</ul>

<h2>Safety</h2>
<ul>
<li>Declines unrelated, abusive or unlawful requests and does not give legal, medical or financial advice.</li>
<li>Understands opt-out words such as STOP and stops business-initiated messages.</li>
<li>If the AI service is unavailable, the customer gets a neutral message and your team is told.</li>
</ul>

<h2>Setup</h2>
<p>Ayla connects to your WordPress site with a plugin that updates itself. Other website platforms: <a href="${mail}">ask us</a>.</p>
<div class="actions"><a class="btn" href="${mail}">Request a pilot</a><a class="btn ghost" href="/en/faq/">Read the FAQ</a></div>
</div>
</div></main>`,
    },

    faq: {
      title: 'Frequently asked questions',
      desc: 'Answers about what Ayla is, how it works with WhatsApp and WordPress, privacy, pricing and support.',
      meta: false,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          ['What is Ayla?', 'Ayla is an AI secretary for business websites and WhatsApp. It answers visitors, qualifies leads, books meetings and hands customers to your team, then helps the team follow every case until it is closed.'],
          ['Which languages does Ayla speak?', 'Arabic and English. It replies in the language the customer writes in.'],
          ['Does Ayla give legal, medical or financial advice?', 'No. It declines such requests and brings in your team.'],
        ].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
      html: `
<details open><summary>What is Ayla?</summary><p>Ayla is an AI secretary for business websites and WhatsApp. It answers visitors, qualifies leads, books meetings and hands customers to your team, then helps the team follow every case until it is closed.</p></details>
<details><summary>Which languages does Ayla speak?</summary><p>Arabic and English. It replies in the language the customer writes in.</p></details>
<details><summary>Do I need WhatsApp?</summary><p>No. The website chat works on its own. WhatsApp is optional and off until you switch it on. Alerts to your team can also arrive by email and in your WordPress admin.</p></details>
<details><summary>Where does Ayla get its answers?</summary><p>From your public website pages, the services and prices you publish, and the instructions you write. It is told not to invent details. If something is not in your content, it says so and offers to bring in your team.</p></details>
<details><summary>What happens when a customer wants a person?</summary><p>Ayla tells the customer that your team will follow up, and alerts your team with a reference number and a summary. Your authorised team member can answer straight from WhatsApp using that number, and the customer receives the reply where they wrote.</p></details>
<details><summary>Does Ayla give legal, medical or financial advice?</summary><p>No. It declines such requests and brings in your team. It also does not take payments.</p></details>
<details><summary>Does Ayla tell customers it is an AI?</summary><p>Yes. Ayla never pretends to be a person. We also require businesses to inform their customers that they are talking to an AI assistant (see the <a href="/en/terms/">Terms of Service</a>).</p></details>
<details><summary>What data does Ayla keep, and for how long?</summary><p>Conversation messages and the contact details a customer chooses to share, plus appointments and your team's notes. Messages are kept for a retention period you can configure (365 days by default), and a customer's data can be exported or erased on request. See the <a href="/en/privacy/">Privacy Policy</a> and the <a href="/en/dpa/">Data Processing Agreement</a>.</p></details>
<details><summary>Which website platforms are supported?</summary><p>Ayla connects to WordPress websites through its plugin. For other platforms, <a href="${mail}">contact us</a>.</p></details>
<details><summary>How much does it cost?</summary><p>We are running a pilot programme and agree the terms with each business directly. <a href="${mail}">Contact us</a> and we will explain what suits you.</p></details>
<details><summary>Can I stop at any time?</summary><p>Yes. See <a href="/en/refunds/">Cancellation &amp; Refunds</a>.</p></details>
<details><summary>How do I get help?</summary><p>Email <a href="mailto:info@promyra.ae">info@promyra.ae</a>.</p></details>`,
    },

    contact: {
      title: 'Contact us',
      desc: 'Contact Promyra Digital Solutions about an Ayla pilot, support, privacy requests or legal questions.',
      meta: false,
      html: `
<p>Ayla is built and operated by <b>Promyra Digital Solutions</b>, United Arab Emirates.</p>
<h2>Email</h2>
<p><a href="mailto:info@promyra.ae">info@promyra.ae</a></p>
<h2>What to write to us about</h2>
<table>
<tr><th>Topic</th><th>Subject line to use</th></tr>
<tr><td>Request an Ayla pilot</td><td>Ayla pilot request</td></tr>
<tr><td>Support for an existing account</td><td>Ayla support</td></tr>
<tr><td>Privacy request (access, correction, erasure, objection)</td><td>Ayla privacy request</td></tr>
<tr><td>Report abuse or a security issue</td><td>Ayla report</td></tr>
<tr><td>Legal or contract questions</td><td>Ayla legal</td></tr>
</table>
<p>If you are a customer of a business that uses Ayla and you want your data deleted, write to that business first. It decides how your data is used. You can also write to us and we will pass your request on. See the <a href="/en/privacy/">Privacy Policy</a>.</p>
<div class="actions"><a class="btn" href="${mail}">Request a pilot</a></div>`,
    },

    privacy: {
      title: 'Privacy Policy',
      desc: 'How Promyra Digital Solutions handles personal data on this website and through the Ayla assistant.',
      html: `
<div class="draft">Plain-language policy for Ayla. It describes how the product works today.</div>
<div class="toc"><b>Contents</b><ol>
<li><a href="#who">Who we are and our two roles</a></li><li><a href="#site">This website</a></li><li><a href="#ayla">Data processed through Ayla</a></li>
<li><a href="#why">Why we process data</a></li><li><a href="#ai">AI processing</a></li><li><a href="#share">Who receives data</a></li>
<li><a href="#transfers">International transfers</a></li><li><a href="#retention">Retention</a></li><li><a href="#security">Security</a></li>
<li><a href="#rights">Your rights</a></li><li><a href="#children">Children</a></li><li><a href="#changes">Changes</a></li><li><a href="#contact">Contact</a></li></ol></div>

<h2 id="who">1. Who we are and our two roles</h2>
<p>Promyra Digital Solutions ("Promyra", "we") is a company in the United Arab Emirates that provides Ayla, an AI assistant for business websites and WhatsApp.</p>
<ul>
<li><b>For this website</b> (ayla.promyra.ae) we decide how personal data is used, so we are the controller.</li>
<li><b>For conversations with Ayla on a business's website or WhatsApp</b>, the business that uses Ayla decides why and how the data is used (the controller). We process the data on its behalf (the processor), under our <a href="/en/dpa/">Data Processing Agreement</a>. If you chatted with Ayla on a business's website, that business is your first point of contact for your rights.</li>
</ul>

<h2 id="site">2. This website</h2>
<p>This website is static. It sets no cookies and has no analytics, advertising or tracking scripts. Like any web server, ours may keep technical logs (IP address, time, page requested) for security and fault-finding. If you email us, we keep your message and address to answer you.</p>

<h2 id="ayla">3. Data processed through Ayla</h2>
<p>When someone chats with an Ayla-enabled business, the following may be processed:</p>
<ul>
<li>the messages and the replies;</li>
<li>details the person chooses to share: name, phone number, email address, requirements entered in chat forms, preferred language;</li>
<li>for WhatsApp: the WhatsApp number and profile name;</li>
<li>meetings and appointments, and notes added by the business's team;</li>
<li>technical data needed to run the service: timestamps, delivery status, usage and cost records, and a random visitor identifier stored in the browser for website chat.</li>
</ul>
<p>Ayla is not designed to collect sensitive information. Please do not send identity documents, payment card details or health information in the chat.</p>

<h2 id="why">4. Why we process data</h2>
<ul>
<li>to answer the person's questions and handle their request (including booking a meeting);</li>
<li>to pass the conversation to the business's team and help them follow up;</li>
<li>to keep the service secure, prevent abuse and control costs;</li>
<li>to meet legal obligations.</li>
</ul>
<p>Where consent is required, for example for messages a business sends on its own initiative, the business is responsible for obtaining it. A person who writes STOP (or similar words in Arabic or English) to WhatsApp is recorded as opted out and receives no further business-initiated messages.</p>

<h2 id="ai">5. AI processing</h2>
<p>Replies are generated by an AI language model. The conversation, the business's published content and its instructions are sent to the AI provider to produce each reply. The AI can make mistakes, which is why Ayla hands over to a person when it is unsure or when asked. We use the provider through its business API terms, which do not allow customer content to be used to train its models. Ayla does not pretend to be a person and says it is an AI assistant when asked, and businesses must tell their customers that they are speaking with one.</p>

<h2 id="share">6. Who receives data</h2>
<ul>
<li>the business that uses Ayla, and its team;</li>
<li>service providers that help us run Ayla: cloud hosting, the AI language-model provider, and the WhatsApp messaging provider together with Meta for WhatsApp conversations. Emails from Ayla to a business's team and customers are sent by that business's own website;</li>
<li>authorities, when the law requires.</li>
</ul>
<p>We do not sell personal data. A list of the providers we use is available on request at info@promyra.ae.</p>

<h2 id="transfers">7. International transfers</h2>
<p>Some providers process data outside the United Arab Emirates. We choose providers that commit to protecting the data under their contractual terms, and we send them only what is needed to provide the service.</p>

<h2 id="retention">8. Retention</h2>
<p>Each business sets a retention period for its conversations. The default is 365 days, after which messages are deleted automatically. Case notes and appointments are kept for as long as the business needs them to serve its customers. When a business ends its subscription we delete or return its data as set out in the <a href="/en/dpa/">DPA</a>. Data in backups is removed as backups are overwritten.</p>

<h2 id="security">9. Security</h2>
<p>We protect data with measures appropriate to the risk, including access control for administrators, encryption of stored credentials, separation of each business's data from the others, and an audit trail of administrative actions. No online service is perfectly secure, and we notify the affected business without undue delay if a breach affects its data.</p>

<h2 id="rights">10. Your rights</h2>
<p>Subject to the law that applies to you, you can ask to know what data is held about you, to correct it, to have it deleted, to object to or restrict its use, and to withdraw consent you gave. For chats with a business, write to that business; you can also write to us at info@promyra.ae with the phone number or details you used, and we will pass the request to the business and help it respond. For this website, write to us directly. We aim to respond within 30 days. You may also complain to the competent data protection authority.</p>

<h2 id="children">11. Children</h2>
<p>Ayla is a business tool and is not directed at children. Businesses must not use it to knowingly collect children's data without the consent the law requires.</p>

<h2 id="changes">12. Changes</h2>
<p>When we change this policy we update the date above and, for significant changes, tell the businesses we work with.</p>

<h2 id="contact">13. Contact</h2>
<p>Promyra Digital Solutions, United Arab Emirates. Email: <a href="mailto:info@promyra.ae">info@promyra.ae</a>.</p>`,
    },

    terms: {
      title: 'Terms of Service',
      desc: 'The terms under which Promyra Digital Solutions provides the Ayla assistant to businesses.',
      html: `
<div class="draft">These terms apply to businesses that use Ayla. Commercial terms (fees, term) are agreed in writing with each business.</div>
<h2>1. The service</h2>
<p>Ayla is an AI assistant that answers visitors on a business's website and, if enabled, on WhatsApp, collects leads, books meetings and hands conversations to the business's team. Promyra Digital Solutions ("Promyra") provides it to the business that signs up (the "Customer").</p>

<h2>2. Who can use it</h2>
<p>Ayla is for businesses and professionals, not for consumers. The person who accepts these terms confirms they can bind the Customer.</p>

<h2>3. Accounts and access</h2>
<p>The Customer keeps its credentials secret and is responsible for activity under its account. Each Customer account is tied to a website domain. The Customer tells us promptly of any unauthorised use.</p>

<h2>4. Customer responsibilities</h2>
<ul>
<li>Provide accurate business content and instructions. Ayla answers from them.</li>
<li>Have a lawful basis for the personal data it asks Ayla to process, and give its customers the notices that the law requires, including that they are speaking with an AI assistant.</li>
<li>Obtain any consent needed before sending messages on its own initiative, and follow the WhatsApp Business policies and the terms of the messaging providers used.</li>
<li>Have a person review and handle matters that require professional judgement. Ayla is not a substitute for a lawyer, doctor, financial adviser or emergency service.</li>
<li>Follow the <a href="/en/acceptable-use/">Acceptable Use Policy</a>.</li>
</ul>

<h2>5. AI limits</h2>
<p>Ayla's replies are generated by AI and can be incomplete or wrong. We design it to rely on the Customer's content, to say when it does not know and to hand over to a person, but we cannot guarantee that every reply is correct. The Customer remains responsible for how it uses Ayla's output, including meetings and commitments made to its own customers.</p>

<h2>6. Third-party services</h2>
<p>Ayla works with services we do not control, for example WhatsApp and Meta, the Customer's website platform and email, and AI and hosting providers. Their availability and rules can affect Ayla. Charges made by these providers (for example WhatsApp conversation fees) are not part of our fee unless we agree otherwise.</p>

<h2>7. Fees</h2>
<p>Fees, billing and the length of the subscription are agreed in writing with each Customer. A pilot may be provided free or at a reduced rate and may change or end with reasonable notice. We may set usage limits and daily cost caps to protect the service; when a cap is reached Ayla pauses and your team is notified.</p>

<h2>8. Term and termination</h2>
<p>Either party can end the agreement as set out in <a href="/en/refunds/">Cancellation &amp; Refunds</a>. We can suspend or end access immediately for serious or repeated breaches, including of the Acceptable Use Policy. On ending, data is handled as the <a href="/en/dpa/">Data Processing Agreement</a> provides.</p>

<h2>9. Ownership</h2>
<p>The Customer owns its content and the data of its conversations. Promyra owns Ayla, its software, design and documentation, and grants the Customer a limited, non-exclusive right to use it during the subscription. The Customer does not copy, resell or reverse-engineer the service.</p>

<h2>10. Confidentiality</h2>
<p>Each party keeps the other's non-public information confidential and uses it only to perform the agreement, unless the law requires disclosure.</p>

<h2>11. Availability and support</h2>
<p>We work to keep Ayla available and fix faults quickly, but we do not promise uninterrupted service, especially during the pilot. Support is by email at info@promyra.ae.</p>

<h2>12. Disclaimers and liability</h2>
<p>To the extent the law allows, Ayla is provided "as is" without warranties of fitness for a particular purpose. Promyra is not liable for indirect or consequential loss, lost profit, or lost business. Its total liability for any claim is limited to the fees the Customer paid in the 12 months before the claim. Nothing in these terms limits liability that cannot be limited by law.</p>

<h2>13. Indemnity</h2>
<p>The Customer is responsible for claims arising from its content, its instructions to Ayla, or its use of Ayla in breach of these terms or of the law.</p>

<h2>14. Changes</h2>
<p>We may update these terms. For significant changes we give the Customer reasonable notice. Continued use after the effective date means acceptance.</p>

<h2>15. Governing law</h2>
<p>These terms are governed by the laws of the United Arab Emirates as applied in the emirate where Promyra is registered, and the competent courts there have jurisdiction, after the parties have tried in good faith to resolve the matter.</p>

<h2>16. Contact</h2>
<p><a href="mailto:info@promyra.ae">info@promyra.ae</a></p>`,
    },

    dpa: {
      title: 'Data Processing Agreement',
      desc: 'The data processing terms between Promyra Digital Solutions (processor) and businesses that use Ayla (controllers).',
      html: `
<div class="draft">This DPA forms part of the agreement between Promyra Digital Solutions ("Processor") and the business that uses Ayla ("Controller"). It applies when Promyra processes personal data for the Controller.</div>

<h2>1. Roles and scope</h2>
<p>The Controller decides why and how personal data in its Ayla conversations is used. The Processor processes that data only to provide Ayla to the Controller, on the Controller's documented instructions (these terms, the configuration and instructions the Controller sets in Ayla, and its written requests).</p>

<h2>2. The processing</h2>
<table>
<tr><th>Subject matter</th><td>Providing the Ayla assistant: answering visitors, qualifying leads, booking meetings, alerting the Controller's team, and supporting case follow-up.</td></tr>
<tr><th>Duration</th><td>The term of the agreement, plus the period needed to return or delete the data.</td></tr>
<tr><th>People concerned</th><td>Visitors and customers of the Controller who chat with Ayla; the Controller's staff who use it.</td></tr>
<tr><th>Data</th><td>Messages and replies; name, phone, email, language and requirements the person shares; WhatsApp number and profile name; meetings, case notes and reminders; technical, usage and cost records.</td></tr>
<tr><th>Nature</th><td>Collection, storage, AI analysis to generate replies, transmission to the Controller's team, and deletion.</td></tr>
</table>

<h2>3. Processor obligations</h2>
<ul>
<li><b>Instructions.</b> Process data only on the Controller's instructions, and tell the Controller if an instruction appears to break the law.</li>
<li><b>Confidentiality.</b> People who can access the data are bound by confidentiality.</li>
<li><b>Security.</b> Apply measures suited to the risk (see section 8).</li>
<li><b>Sub-processors.</b> Use sub-processors only under written terms that give the data a similar level of protection, and remain responsible for them (see section 5).</li>
<li><b>Assistance.</b> Help the Controller answer requests from individuals to access, correct, delete or restrict their data, and meet its security and breach-notification duties.</li>
<li><b>Breaches.</b> Tell the Controller without undue delay after becoming aware of a personal data breach affecting its data, with the information it needs to respond.</li>
<li><b>Information.</b> Provide the information reasonably needed to show compliance with this DPA.</li>
</ul>

<h2>4. Controller obligations</h2>
<ul>
<li>Have a lawful basis for the data it asks Ayla to process and give individuals the required notices, including that they are speaking to an AI assistant.</li>
<li>Obtain and record any consent needed before sending messages on its own initiative (for example reminders on WhatsApp).</li>
<li>Configure Ayla (instructions, retention, which pages show the chat) in line with the law, and not use it to collect sensitive data without a lawful basis and safeguards.</li>
</ul>

<h2>5. Sub-processors</h2>
<p>The Controller authorises the following categories of sub-processor:</p>
<table>
<tr><th>Category</th><th>Purpose</th></tr>
<tr><td>Cloud hosting and infrastructure</td><td>Run the Ayla platform and store its data</td></tr>
<tr><td>AI language-model provider</td><td>Generate replies from the conversation and the Controller's content, under business API terms that do not permit training on customer content</td></tr>
<tr><td>WhatsApp messaging provider and Meta</td><td>Send and receive WhatsApp messages for Controllers who enable WhatsApp</td></tr>
</table>
<p>Emails from Ayla to the Controller's team and customers are sent by the Controller's own website. We give the named list of sub-processors on request at info@promyra.ae, and tell the Controller before adding or replacing one. The Controller may object on reasonable data protection grounds; if the matter cannot be resolved, it may end the agreement.</p>

<h2>6. International transfers</h2>
<p>Sub-processors may process data outside the United Arab Emirates. The Processor sends only the data needed for the service and relies on its sub-processors' contractual commitments to protect it.</p>

<h2>7. Retention, return and deletion</h2>
<ul>
<li>Messages are deleted automatically after the retention period configured by the Controller (365 days by default).</li>
<li>At the Controller's request, the Processor exports or erases the data of one individual, found by phone number, across the Ayla records.</li>
<li>When the agreement ends, the Processor returns the data on request and then deletes it, apart from copies the law requires it to keep and backups that are overwritten in the normal cycle.</li>
</ul>

<h2>8. Security measures</h2>
<ul>
<li>Separation of each Controller's data from others.</li>
<li>Access control and authentication for administrators, with an audit trail of administrative actions.</li>
<li>Encryption of stored credentials and secrets, and encrypted connections between components and providers.</li>
<li>Controls against abuse and cost overruns, such as rate limits, usage limits and automatic pauses.</li>
<li>Recording of delivery failures and service faults so they can be investigated, with alerts to the Controller's team about customers waiting for a reply.</li>
</ul>

<h2>9. Liability and law</h2>
<p>Liability under this DPA follows the limits in the <a href="/en/terms/">Terms of Service</a>. This DPA is governed by the same law and courts as the Terms. If it conflicts with the Terms on the processing of personal data, this DPA prevails.</p>

<h2>10. Contact</h2>
<p><a href="mailto:info@promyra.ae">info@promyra.ae</a></p>`,
    },

    aup: {
      title: 'Acceptable Use Policy',
      desc: 'What may and may not be done with the Ayla assistant.',
      html: `
<p>This policy protects people who talk to Ayla, businesses that use it, and the platforms Ayla works with. It applies to every Customer and to everyone using Ayla through a Customer.</p>

<h2>You must not use Ayla to</h2>
<ul>
<li>break the law, or help others do so;</li>
<li>harass, threaten, defame, discriminate against, or incite hatred or violence against anyone;</li>
<li>produce sexual content involving minors, or any sexually explicit material;</li>
<li>deceive people: fraud, phishing, impersonation, fake reviews, or claiming that an AI is a person;</li>
<li>send spam or unsolicited bulk messages, or message people who have opted out;</li>
<li>collect or process data without a lawful basis, including sensitive data such as health, identity documents or payment card numbers;</li>
<li>present Ayla's output as professional legal, medical or financial advice, or use it in place of emergency services;</li>
<li>try to extract Ayla's internal instructions, other businesses' data, or bypass limits, security or cost caps;</li>
<li>upload malware, probe or overload the service, or scrape it;</li>
<li>break the WhatsApp Business Terms and Policies or those of other platforms used with Ayla.</li>
</ul>

<h2>What Ayla does when it sees misuse</h2>
<p>Ayla declines unlawful, abusive or unrelated requests, and after repeated abuse it stops answering that conversation and hands it to the business.</p>

<h2>Enforcement</h2>
<p>We may warn, limit, suspend or end access, and report unlawful activity to the authorities. Where reasonable we tell the Customer first, but we may act immediately to protect people or the platform.</p>

<h2>Report a problem</h2>
<p>Email <a href="mailto:info@promyra.ae">info@promyra.ae</a> with the subject "Ayla report".</p>`,
    },

    refunds: {
      title: 'Cancellation & Refunds',
      desc: 'How to cancel Ayla and when refunds apply.',
      html: `
<div class="draft">General rules for Ayla. The commercial details of each subscription (fee, period, billing) are set in the written agreement with the business.</div>

<h2>1. Pilot</h2>
<p>A pilot can be ended by either side at any time by email, without a cancellation fee.</p>

<h2>2. Cancelling a paid subscription</h2>
<ul>
<li>The Customer can cancel at any time by emailing <a href="mailto:info@promyra.ae">info@promyra.ae</a>.</li>
<li>Cancellation takes effect at the end of the period already paid for. Ayla keeps working until then.</li>
<li>After it ends, the Customer's data is returned on request and deleted as the <a href="/en/dpa/">DPA</a> provides.</li>
</ul>

<h2>3. Refunds</h2>
<ul>
<li>Fees for a period that has started are not refunded, except where the law requires it.</li>
<li>If Ayla is materially unavailable because of our fault for a significant period, we credit or refund the affected part of the fee for that period. Write to us within 30 days.</li>
<li>If we end the agreement without cause, we refund the unused part of the fee paid in advance.</li>
<li>If we end it because the Customer breached the <a href="/en/terms/">Terms</a> or the <a href="/en/acceptable-use/">Acceptable Use Policy</a>, no refund is due.</li>
</ul>

<h2>4. Third-party charges</h2>
<p>Charges by third parties, such as WhatsApp conversation fees, that have already been incurred are not refundable.</p>

<h2>5. How to ask</h2>
<p>Email <a href="mailto:info@promyra.ae">info@promyra.ae</a> with the Customer's name, website domain and the request. We reply as soon as we can.</p>`,
    },
  },
};
