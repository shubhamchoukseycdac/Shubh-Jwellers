import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";

export const metadata: Metadata = { title: "Privacy" };

// A plain-language starting point. Have it reviewed against your own practice (and the DPDP Act) before launch.
export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:py-12">
      <Breadcrumbs items={[{ label: "Privacy" }]} />
      <h1 className="font-serif text-4xl font-bold text-maroon">How Shubh uses your data</h1>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-ink/90">
        <section>
          <h2 className="font-serif text-xl font-semibold">What we keep</h2>
          <p>Your account details (name, mobile, email, address, date of birth, gender) when you give them, your orders, and the pieces you save to your wishlist.</p>
        </section>
        <section>
          <h2 className="font-serif text-xl font-semibold">Personalisation, only if you agree</h2>
          <p>If you tap &ldquo;Yes, personalise&rdquo;, we record the pieces you view, what you search for, and what you add to your cart or wishlist. We use it to suggest jewellery and so our customer care team can reach out if you had trouble or a question. If you say no, nothing like this is sent to our servers. Suggestions on your own device still work from what you looked at there.</p>
        </section>
        <section>
          <h2 className="font-serif text-xl font-semibold">Payment problems</h2>
          <p>If a payment fails, we note it against your account so we can help you finish the purchase, even if you chose not to be personalised.</p>
        </section>
        <section>
          <h2 className="font-serif text-xl font-semibold">Messages</h2>
          <p>Phone notifications and WhatsApp messages are sent only if you turn them on. Pick the topics you want in your account, and switch them off at any time.</p>
        </section>
        <section>
          <h2 className="font-serif text-xl font-semibold">Your choices</h2>
          <p>You can change your profile, your notification topics and the personalisation switch in <a className="underline" href="/account">My account</a>. To have your data removed, contact customer care.</p>
        </section>
      </div>
    </div>
  );
}
