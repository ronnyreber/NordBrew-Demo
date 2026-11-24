import { Ablauf } from "@/components/Ablauf";
import { Angebot } from "@/components/Angebot";
import { AnfrageFormular } from "@/components/AnfrageFormular";
import { Fusszeile } from "@/components/Fusszeile";
import { Geraete } from "@/components/Geraete";
import { Hero } from "@/components/Hero";
import { Kopfzeile } from "@/components/Kopfzeile";

export default function Startseite() {
  return (
    <>
      <Kopfzeile />
      <main>
        <Hero />
        <Geraete />
        <Angebot />
        <AnfrageFormular />
        <Ablauf />
      </main>
      <Fusszeile />
    </>
  );
}
