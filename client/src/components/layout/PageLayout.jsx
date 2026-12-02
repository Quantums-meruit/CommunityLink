import Navbar from "./Navbar";
import Footer from "./Footer";

export default function PageLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#f6f2ea] text-[#14211a] flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-5 py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}