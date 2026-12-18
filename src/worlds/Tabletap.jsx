import { useState } from 'react';
import '../styles/demos.css';

// Four dishes from the project's demo restaurant.
const menu = [['Paneer Tikka', 249], ['Dal Makhani', 220], ['Butter Naan', 45], ['Mango Lassi', 90]];
const steps = ['New', 'Preparing', 'Ready'];

// The diner's phone and the kitchen board share one order. The kitchen's side sets the price.
export default function Tabletap() {
  const [cart, setCart] = useState([1, 1, 2, 0]);
  const [cheat, setCheat] = useState(false);
  const [orders, setOrders] = useState([{ n: 1, cart: [0, 1, 2, 1], step: 1 }]);
  const bill = (c) => c.reduce((s, q, i) => s + q * menu[i][1], 0);
  const set = (i, d) => setCart(cart.map((q, k) => (k === i ? Math.max(0, Math.min(9, q + d)) : q)));
  const mine = orders.findLast((o) => o.mine);
  const place = () => setOrders([...orders.filter((o) => o.step < 3), { n: orders.at(-1).n + 1, cart, step: 0, mine: true, said: cheat ? 1 : null }].slice(-4));
  const move = (n) => setOrders(orders.map((o) => (o.n === n ? { ...o, step: Math.min(2, o.step + 1) } : o)));
  return (
    <div className="tb">
      <div className="tb__phone">
        <p className="tb__head"><b>Table 4</b><span aria-live="polite">{mine ? `Order ${mine.n}: ${steps[mine.step].toLowerCase()}` : 'Tap to add'}</span></p>
        <ul>
          {menu.map(([dish, price], i) => (
            <li key={dish}>
              <span>{dish}<small>₹{price}</small></span>
              <span className="tb__qty">
                <button type="button" aria-label={`One ${dish} less`} onClick={() => set(i, -1)}>−</button><b>{cart[i]}</b>
                <button type="button" aria-label={`One ${dish} more`} onClick={() => set(i, 1)}>+</button>
              </span>
            </li>
          ))}
        </ul>
        <label className="tb__cheat"><input type="checkbox" checked={cheat} onChange={(e) => setCheat(e.target.checked)} />Tamper: make this phone say ₹1</label>
        <button type="button" className="wbtn wbtn--fill" disabled={!bill(cart)} onClick={place}>Order for ₹{cheat ? 1 : bill(cart)}</button>
      </div>
      <div className="tb__board" aria-label="Kitchen board">
        {steps.map((s, k) => (
          <div key={s} className="tb__col">
            <p>{s}</p>
            {orders.filter((o) => o.step === k).map((o) => (
              <button key={o.n} type="button" className="tb__ticket" onClick={() => move(o.n)} disabled={k === 2}>
                <b>Order {o.n}</b>
                {o.cart.map((q, i) => q > 0 && <span key={menu[i][0]}>{q} × {menu[i][0]}</span>)}
                <em>₹{bill(o.cart)}{o.said && <small>The phone said ₹{o.said}. The server priced it.</small>}</em>
                {k < 2 && <i>{k ? 'Mark ready' : 'Start cooking'}</i>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
