import { Page } from './Shop';
import credits from '../data/photoCredits.json';

export function Shipping() {
  return (
    <Page title="Shipping Policy" sub="How and when your order reaches you.">
      <div className="prose">
        <h3>Delivery time</h3><p>Partner stores dispatch orders within 24 hours and usually arrive in 2–4 working days. Remote pincodes may take up to 7 days.</p>
        <h3>Delivery charges</h3><p>Free delivery on orders of ₹199 and above. Orders below ₹199 carry a flat ₹40 fee.</p>
        <h3>Tracking</h3><p>Track your parcel from the Track Your Order page or from Order history after signing in.</p>
        <h3>Missed delivery</h3><p>Our courier tries up to three times. After that the parcel is returned and refunded minus shipping.</p>
      </div>
    </Page>
  );
}

export function Returns() {
  return (
    <Page title="Return & Refund Policy" sub="Easy returns within 7 days.">
      <div className="prose">
        <h3>Eligibility</h3><p>Unused items in original packaging can be returned within 7 days of delivery. Personalised products and opened art supplies cannot be returned.</p>
        <h3>How to return</h3><p>Open the order in Order history, choose Return or refund, and we will arrange a free pickup.</p>
        <h3>Refunds</h3><p>Refunds go to the original payment method within 5–7 working days of the pickup. Cash on delivery refunds are sent to your bank account or as store credit.</p>
        <h3>Damaged or wrong item</h3><p>Contact us within 48 hours with a photo and we will replace it at no cost.</p>
      </div>
    </Page>
  );
}

export function Credits() {
  return (
    <Page title="Image credits" sub="Product photos are used under free licences from Wikimedia Commons.">
      <ul className="credits">
        {Object.values(credits).map((c) => (
          <li key={c.source}><a href={c.source} target="_blank" rel="noreferrer">{c.title.replace('File:', '')}</a> · {c.author.slice(0, 60)} · {c.license}</li>
        ))}
      </ul>
    </Page>
  );
}
