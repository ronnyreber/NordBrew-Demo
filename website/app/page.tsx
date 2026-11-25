import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Machines } from "@/components/Machines";
import { Offering } from "@/components/Offering";
import { RequestForm } from "@/components/RequestForm";
import { Steps } from "@/components/Steps";

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Machines />
        <Offering />
        <RequestForm />
        <Steps />
      </main>
      <Footer />
    </>
  );
}
