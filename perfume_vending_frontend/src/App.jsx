import React, { useEffect, useState } from 'react';
import axios from 'axios';

function loadScript(src) {
  return new Promise(resolve => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const perfumeImages = [
  'https://dummyimage.com/200x200/90caf9/fff&text=Fresh+Aqua',
  'https://dummyimage.com/200x200/f48fb1/fff&text=Mystic+Woods',
  'https://dummyimage.com/200x200/80cbc4/fff&text=Citrus+Bliss',
  'https://dummyimage.com/200x200/ffcc80/fff&text=Oriental+Spice'
];

function App() {
  const [perfumes, setPerfumes] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    axios.get('http://localhost:5000/api/perfumes')
      .then(res => setPerfumes(res.data))
      .catch(() => setMessage('Failed to fetch perfumes'));
    loadScript('https://checkout.razorpay.com/v1/checkout.js');
  }, []);

  const startPayment = async (perfume) => {
    setMessage('');
    try {
      const res = await axios.post('http://localhost:5000/api/create-order', { perfumeId: perfume.id });
      const { order, key } = res.data;
      const options = {
        key,
        amount: order.amount,
        currency: order.currency,
        name: perfume.name,
        description: "Perfume Spray",
        image: perfumeImages[perfume.id - 1],
        order_id: order.id,
        handler: async (response) => {
          setMessage('Processing payment...');
          await axios.post('http://localhost:5000/api/verify-payment', {
            orderId: order.id,
            perfumeId: perfume.id,
            paymentId: response.razorpay_payment_id,
            paymentStatus: 'paid'
          });
          setMessage(`Payment successful! You may proceed to use the vending machine.`);
        },
        prefill: {
          name: '',
          email: '',
          contact: ''
        },
        notes: {
          perfume_id: perfume.id
        },
        theme: { color: "#3399cc" }
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setMessage('Error initiating payment or saving transaction');
    }
  };

  return (
    <div style={{maxWidth:800,margin:"auto",padding:16,display:"flex",flexDirection:"column",alignItems:"center"}}>
      <h1>Perfume Vending Machine</h1>
      <div style={{display:"flex",gap:24,flexWrap:"wrap",justifyContent:"center"}}>
        {perfumes.map((p, idx) => (
          <div key={p.id}
               style={{
                 width: 220, padding: 16, margin: 12, background: "#f9f9f9",
                 borderRadius: 10, textAlign: "center", boxShadow: "1px 1px 8px #ccc"
               }}>
            <img src={perfumeImages[idx]} alt={p.name} style={{width:180,marginBottom:8}}/>
            <h2 style={{margin: "8px 0"}}>{p.name}</h2>
            <h3>₹{p.price}</h3>
            <button
              style={{
                padding: "8px 16px", backgroundColor: "#82b1ff", color: "#222",
                border: "none", borderRadius: 6, marginTop: 10, cursor:'pointer'
              }}
              onClick={() => startPayment(p)}
            >Buy & Generate QR</button>
          </div>
        ))}
      </div>
      {message && <div style={{marginTop:30, color:"green", fontWeight:600, fontSize:22}}>{message}</div>}
    </div>
  );
}

export default App;
