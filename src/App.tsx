import { Routes, Route } from 'react-router-dom';
import Header from './components/common/layout/Header';
import Balance from './pages/Balance';
import Wrap from './pages/Wrap';
import Transfer from './pages/Transfer'; // 1. Odkomentovaný import

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Transfer />} />
          <Route path="/balance" element={<Balance />} />
          <Route path="/wrap" element={<Wrap />} />
        </Routes>
      </main>
    </>
  );
}