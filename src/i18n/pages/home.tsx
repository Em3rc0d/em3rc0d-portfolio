import Image from "next/image";
import Link from "next/link";
import { profile } from "@/content/profile";
import { systemCases } from "@/content/systems";
import { localePath, type Locale } from "@/i18n/config";

type ProofCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  primary: string;
  cv: string;
  contact: string;
  proofLabel: string;
  proofTitle: string;
  proofLead: string;
  openProject: string;
  proves: string;
  more: string;
  moreLead: string;
  allProjects: string;
  practiceLabel: string;
  practiceTitle: string;
  practiceLead: string;
  practices: readonly { title: string; body: string }[];
  aboutLabel: string;
  aboutTitle: string;
  aboutBody: string;
  current: string;
  education: string;
  contactLabel: string;
  contactTitle: string;
  contactBody: string;
  email: string;
  linkedin: string;
  github: string;
};

const copy: Record<Locale, ProofCopy> = {
  en: {
    eyebrow: "Software Engineer · Full Stack · Applied AI",
    title: "I design and ship software systems that survive real-world constraints.",
    lead: "I work across product, architecture, frontend, backend, data and AI — turning ambiguous operational problems into systems that can be inspected, tested and used.",
    primary: "See selected work", cv: "View CV", contact: "Contact me",
    proofLabel: "Selected evidence", proofTitle: "Three projects. Three different engineering problems.",
    proofLead: "I would rather show a few systems with clear boundaries than a wall of technologies.",
    openProject: "Open case study", proves: "What it demonstrates",
    more: "More systems", moreLead: "Supporting work and research with explicit evidence boundaries.",
    allProjects: "Browse all projects",
    practiceLabel: "Engineering practice", practiceTitle: "How I approach difficult systems.",
    practiceLead: "The common thread is not a framework. It is making uncertainty, state and responsibility explicit before implementation.",
    practices: [
      { title: "System design before code", body: "Requirements, contracts, architecture and failure boundaries are closed before implementation expands." },
      { title: "AI as an engineering tool", body: "I direct AI agents through bounded tasks, review outputs and keep authority in specifications, tests and evidence." },
      { title: "Truthful product states", body: "Missing data, partial execution and unverified claims stay visible instead of being converted into optimistic UI." },
      { title: "Release with evidence", body: "A build is not a release. Runtime, browser, physical or field evidence must match the claim being made." },
    ],
    aboutLabel: "Profile", aboutTitle: "Builder with product and systems responsibility.",
    aboutBody: "I work best where software has to cross boundaries: payments and reports, physical signals and mobile apps, AI models and event semantics, or business workflows and automation.",
    current: "Full Stack Developer at Thradex Tech", education: "Systems & Informatics Engineering · UNMSM · final stage",
    contactLabel: "Contact", contactTitle: "If the problem is complex, that is usually the interesting part.",
    contactBody: "For engineering roles, product work or technical collaboration, send me the context and the constraint that matters most.",
    email: "Email", linkedin: "LinkedIn", github: "GitHub",
  },
  es: {
    eyebrow: "Software Engineer · Full Stack · IA aplicada",
    title: "Diseño y llevo a producción sistemas que resisten restricciones del mundo real.",
    lead: "Trabajo entre producto, arquitectura, frontend, backend, datos e IA para convertir problemas operativos ambiguos en sistemas que se pueden inspeccionar, probar y usar.",
    primary: "Ver trabajo destacado", cv: "Ver CV", contact: "Contactarme",
    proofLabel: "Evidencia seleccionada", proofTitle: "Tres proyectos. Tres problemas de ingeniería distintos.",
    proofLead: "Prefiero mostrar pocos sistemas con límites claros antes que una pared de tecnologías.",
    openProject: "Abrir caso", proves: "Qué demuestra",
    more: "Más sistemas", moreLead: "Trabajo complementario e investigación con límites de evidencia explícitos.",
    allProjects: "Ver todos los proyectos",
    practiceLabel: "Práctica de ingeniería", practiceTitle: "Cómo abordo sistemas difíciles.",
    practiceLead: "El hilo común no es un framework. Es hacer explícitas la incertidumbre, el estado y la responsabilidad antes de ampliar la implementación.",
    practices: [
      { title: "Diseño antes que código", body: "Requisitos, contratos, arquitectura y límites de fallo se cierran antes de expandir la implementación." },
      { title: "IA como herramienta de ingeniería", body: "Dirijo agentes de IA mediante tareas acotadas, reviso resultados y mantengo la autoridad en especificaciones, pruebas y evidencia." },
      { title: "Estados de producto honestos", body: "Datos ausentes, ejecución parcial y claims no verificados permanecen visibles en lugar de convertirse en una UI optimista." },
      { title: "Release con evidencia", body: "Un build no es un release. La evidencia runtime, browser, física o de campo debe corresponder al claim." },
    ],
    aboutLabel: "Perfil", aboutTitle: "Constructor con responsabilidad de producto y sistemas.",
    aboutBody: "Trabajo mejor donde el software cruza fronteras: pagos y reportes, señales físicas y apps móviles, modelos de IA y semántica de eventos, o procesos de negocio y automatización.",
    current: "Full Stack Developer en Thradex Tech", education: "Ingeniería de Sistemas e Informática · UNMSM · etapa final",
    contactLabel: "Contacto", contactTitle: "Si el problema es complejo, normalmente ahí está la parte interesante.",
    contactBody: "Para oportunidades de ingeniería, producto o colaboración técnica, envíame el contexto y la restricción que más importa.",
    email: "Correo", linkedin: "LinkedIn", github: "GitHub",
  },
  pt: {
    eyebrow: "Software Engineer · Full Stack · IA aplicada",
    title: "Projeto e entrego sistemas de software que resistem a restrições do mundo real.",
    lead: "Trabalho entre produto, arquitetura, frontend, backend, dados e IA para transformar problemas operacionais ambíguos em sistemas que podem ser inspecionados, testados e usados.",
    primary: "Ver trabalhos selecionados", cv: "Ver CV", contact: "Entrar em contato",
    proofLabel: "Evidência selecionada", proofTitle: "Três projetos. Três problemas de engenharia diferentes.",
    proofLead: "Prefiro mostrar poucos sistemas com limites claros a uma parede de tecnologias.",
    openProject: "Abrir caso", proves: "O que demonstra",
    more: "Mais sistemas", moreLead: "Trabalho complementar e pesquisa com limites de evidência explícitos.",
    allProjects: "Ver todos os projetos",
    practiceLabel: "Prática de engenharia", practiceTitle: "Como abordo sistemas difíceis.",
    practiceLead: "O fio comum não é um framework. É tornar explícitas a incerteza, o estado e a responsabilidade antes de ampliar a implementação.",
    practices: [
      { title: "Design antes do código", body: "Requisitos, contratos, arquitetura e limites de falha são fechados antes da implementação crescer." },
      { title: "IA como ferramenta de engenharia", body: "Dirijo agentes de IA por tarefas delimitadas, reviso resultados e mantenho a autoridade em especificações, testes e evidências." },
      { title: "Estados de produto honestos", body: "Dados ausentes, execução parcial e claims não verificados permanecem visíveis em vez de virar uma UI otimista." },
      { title: "Release com evidência", body: "Um build não é um release. A evidência de runtime, browser, física ou de campo deve corresponder ao claim." },
    ],
    aboutLabel: "Perfil", aboutTitle: "Builder com responsabilidade de produto e sistemas.",
    aboutBody: "Trabalho melhor onde software cruza fronteiras: pagamentos e relatórios, sinais físicos e apps móveis, modelos de IA e semântica de eventos, ou processos de negócio e automação.",
    current: "Full Stack Developer na Thradex Tech", education: "Engenharia de Sistemas e Informática · UNMSM · etapa final",
    contactLabel: "Contato", contactTitle: "Se o problema é complexo, normalmente essa é a parte interessante.",
    contactBody: "Para vagas de engenharia, produto ou colaboração técnica, envie o contexto e a restrição que mais importa.",
    email: "Email", linkedin: "LinkedIn", github: "GitHub",
  },
};

const proof: Record<Locale, Record<string, { label: string; value: string; evidence: string }>> = {
  en: {
    placaclara: { label: "PRODUCT SYSTEM", value: "Payments, providers, reports and delivery as one customer path.", evidence: "Live production product" },
    autopulse: { label: "CONNECTED SYSTEM", value: "Physical OBD-II signals, durable local sessions and recovery semantics.", evidence: "Physical QA evidence · public release not claimed" },
    echo: { label: "APPLIED AI", value: "Audio classification, temporal event semantics and MQTT delivery in Docker.", evidence: "Controlled MVP evidence · field robustness still bounded" },
  },
  es: {
    placaclara: { label: "SISTEMA DE PRODUCTO", value: "Pagos, proveedores, reportes y entrega como un solo recorrido.", evidence: "Producto en producción" },
    autopulse: { label: "SISTEMA CONECTADO", value: "Señales OBD-II físicas, sesiones locales durables y semántica de recuperación.", evidence: "Evidencia física QA · sin claim de release público" },
    echo: { label: "IA APLICADA", value: "Clasificación de audio, eventos temporales y entrega MQTT dentro de Docker.", evidence: "Evidencia MVP controlada · robustez de campo aún acotada" },
  },
  pt: {
    placaclara: { label: "SISTEMA DE PRODUTO", value: "Pagamentos, provedores, relatórios e entrega em um único fluxo.", evidence: "Produto em produção" },
    autopulse: { label: "SISTEMA CONECTADO", value: "Sinais OBD-II físicos, sessões locais duráveis e semântica de recuperação.", evidence: "Evidência física QA · sem claim de release público" },
    echo: { label: "IA APLICADA", value: "Classificação de áudio, eventos temporais e entrega MQTT em Docker.", evidence: "Evidência MVP controlada · robustez de campo ainda limitada" },
  },
};

const supportingOrder = ["talos", "vigia", "prodagentic", "cv-engine", "finance-sensor", "prompt-machine"];

export function LocalizedHome({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const featured = systemCases.filter((system) => system.placement === "FLAGSHIP" && system.publicability !== "PRIVATE");
  const supporting = supportingOrder.flatMap((slug) => systemCases.filter((system) => system.slug === slug && system.publicability !== "PRIVATE"));

  return <main id="main-content" className="professional-home" lang={locale} tabIndex={-1}>
    <section className="professional-hero" aria-labelledby="professional-title">
      <div className="professional-shell professional-hero-grid">
        <div className="professional-hero-copy">
          <p className="professional-kicker">{t.eyebrow}</p>
          <h1 id="professional-title">{t.title}</h1>
          <p className="professional-lead">{t.lead}</p>
          <div className="professional-actions">
            <a className="button primary" href="#selected-work">{t.primary}<span aria-hidden="true">↓</span></a>
            <a className="button" href={profile.cvDownload}>{t.cv}<span aria-hidden="true">↗</span></a>
            <Link className="professional-text-link" href={localePath(locale, "/contact")}>{t.contact}<span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <aside className="professional-profile-card" aria-label={t.aboutLabel}>
          <Image src={profile.portrait} alt="Eduardo Merino" width={152} height={152} priority/>
          <div>
            <p className="professional-profile-name">{profile.name}</p>
            <p>{profile.role}</p>
            <p>{profile.specialty}</p>
            <p>{profile.location}</p>
          </div>
        </aside>
      </div>
      <div className="professional-shell professional-proof-strip" aria-label={t.proofLabel}>
        <span>PRODUCT</span><span>SYSTEMS</span><span>APPLIED AI</span><span>EVIDENCE-FIRST DELIVERY</span>
      </div>
    </section>

    <section id="selected-work" className="professional-section">
      <div className="professional-shell">
        <div className="professional-section-heading">
          <div><p className="professional-kicker">{t.proofLabel}</p><h2>{t.proofTitle}</h2></div>
          <p>{t.proofLead}</p>
        </div>
        <div className="professional-project-grid">
          {featured.map((system, index) => {
            const p = proof[locale][system.slug];
            return <article className="professional-project" key={system.slug}>
              <header>
                <span className="professional-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="professional-project-type">{p?.label ?? system.category}</span>
              </header>
              <h3>{system.name}</h3>
              <p className="professional-project-summary">{system.summary}</p>
              {p && <div className="professional-proof-box">
                <span>{t.proves}</span>
                <p>{p.value}</p>
                <small>{p.evidence}</small>
              </div>}
              <Link className="professional-project-link" href={localePath(locale, `/systems/${system.slug}`)}>{t.openProject}<span aria-hidden="true">↗</span></Link>
            </article>;
          })}
        </div>
      </div>
    </section>

    <section className="professional-section professional-practice">
      <div className="professional-shell professional-practice-grid">
        <div className="professional-section-heading professional-section-heading-stacked">
          <p className="professional-kicker">{t.practiceLabel}</p>
          <h2>{t.practiceTitle}</h2>
          <p>{t.practiceLead}</p>
        </div>
        <ol className="professional-practice-list">
          {t.practices.map((item, index) => <li key={item.title}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div><h3>{item.title}</h3><p>{item.body}</p></div>
          </li>)}
        </ol>
      </div>
    </section>

    <section className="professional-section">
      <div className="professional-shell">
        <div className="professional-section-heading">
          <div><p className="professional-kicker">{t.more}</p><h2>{t.more}</h2></div>
          <p>{t.moreLead}</p>
        </div>
        <div className="professional-supporting-grid">
          {supporting.map((system) => <Link href={localePath(locale, `/systems/${system.slug}`)} className="professional-supporting-card" key={system.slug}>
            <span>{system.category}</span><h3>{system.name}</h3><p>{system.summary}</p><b aria-hidden="true">↗</b>
          </Link>)}
        </div>
        <Link className="professional-text-link professional-all-projects" href={localePath(locale, "/systems")}>{t.allProjects}<span aria-hidden="true">→</span></Link>
      </div>
    </section>

    <section className="professional-section professional-profile">
      <div className="professional-shell professional-profile-grid">
        <div>
          <p className="professional-kicker">{t.aboutLabel}</p>
          <h2>{t.aboutTitle}</h2>
          <p className="professional-lead-small">{t.aboutBody}</p>
        </div>
        <dl className="professional-facts">
          <div><dt>ROLE</dt><dd>{profile.role}</dd></div>
          <div><dt>EXPERIENCE</dt><dd>{profile.experience}</dd></div>
          <div><dt>CURRENT</dt><dd>{t.current}</dd></div>
          <div><dt>EDUCATION</dt><dd>{t.education}</dd></div>
        </dl>
      </div>
    </section>

    <section className="professional-contact">
      <div className="professional-shell professional-contact-grid">
        <div><p className="professional-kicker">{t.contactLabel}</p><h2>{t.contactTitle}</h2><p>{t.contactBody}</p></div>
        <div className="professional-contact-links">
          <a href={`mailto:${profile.email}`}>{t.email}<span aria-hidden="true">↗</span></a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">{t.linkedin}<span aria-hidden="true">↗</span></a>
          <a href={profile.github} target="_blank" rel="noreferrer">{t.github}<span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>
  </main>;
}
