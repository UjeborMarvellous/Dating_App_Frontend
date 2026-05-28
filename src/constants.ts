import { UserProfile, ChatSession, OnboardingSection } from './types';

export const INITIAL_POINTS = 50;
export const UNLOCK_COST = 25;
export const REVEAL_BUILD_ID = '0x536c65657079536861643077'; // Internal signature

export const DEFAULT_ONBOARDING_ANSWERS = {
  // Personality
  p_new_situations: 'mixed',
  p_organization: 'flow',
  social_battery: 'varies',
  conflict: 'situational',
  helping: 'balanced',

  // Identity
  gender: 'man',
  looking_for: ['woman'],
  queer_mode: false,

  // Attachment
  a_safety: 'both',
  a_responsive: 'secure',
  a_frequency: 'flexible',
  a_conflict_res: 'middle_ground',
  
  // Values
  v_priority: [],
  v_kids: 'open',
  v_pol_rel: 'similar',
  v_finance: 'habits',
  v_dealbreakers: [],

  // Interests
  i_energy: [],
  i_depth: 'moderate',
  i_sharing: 'private',
  i_learning: 'topic',

  // Communication
  c_first_convo: 'flexible',
  c_method: 'text',
  c_quiet: 'understand',
  c_redflags: [],

  // Love Language
  ll_feel: 'words',
  age_range: { min: 18, max: 40 },
  fact_1: '',
  fact_2: '',
  fact_3: '',
  bio: ''
};

export const ONBOARDING_STEPS: OnboardingSection[] = [
  {
    id: 'welcome',
    title: 'Willkommen & Basics',
    description: 'Fangen wir damit an, wer du bist.',
    questions: [
      {
        id: 'name',
        text: 'Wie heißt du?',
        type: 'text',
        placeholder: 'Dein Name oder Spitzname'
      },
      {
        id: 'age',
        text: 'Wie alt bist du?',
        type: 'number',
        min: 18,
        max: 99,
        placeholder: '18-99'
      }
    ]
  },
  {
    id: 'identity',
    title: 'Identität & Suche',
    description: 'Wer bist du und wen möchtest du treffen?',
    questions: [
      {
        id: 'gender',
        text: 'Dein Geschlecht',
        type: 'radio',
        options: [
          { value: 'man', label: 'Mann' },
          { value: 'woman', label: 'Frau' },
          { value: 'diverse', label: 'Divers / Non-Binär' }
        ]
      },
      {
        id: 'looking_for',
        text: 'Ich interessiere mich für...',
        type: 'multiselect',
        options: [
          { value: 'man', label: 'Männer' },
          { value: 'woman', label: 'Frauen' },
          { value: 'diverse', label: 'Diverse / Non-Binäre Personen' }
        ]
      },
      {
        id: 'queer_mode',
        text: 'Queer-Modus aktivieren?',
        type: 'switch'
      },
      {
        id: 'age_range',
        text: 'Welches Alter suchst du?',
        type: 'range',
        min: 18,
        max: 99
      }
    ]
  },
  {
    id: 'location_pref',
    title: 'Standort & Entfernung',
    description: 'Verbindungen in deiner Nähe finden.',
    questions: [
      {
        id: 'loc_city',
        text: 'Wo wohnst du?',
        type: 'location',
        placeholder: 'Stadt oder PLZ eingeben'
      },
      {
        id: 'loc_distance',
        text: 'Maximale Entfernung?',
        type: 'range', // We will reuse range or create a specialized distance type
        min: 0,
        max: 500
      }
    ]
  },
  {
    id: 'attachment',
    title: 'Bindung & Bedürfnisse',
    description: 'Wie du tiefe Verbindungen aufbaust.',
    questions: [
      {
        id: 'a_safety',
        text: 'In Beziehungen fühle ich mich am sichersten, wenn...',
        type: 'radio',
        options: [
          { value: 'communication', label: 'Ich ständige Kommunikation und Rückversicherung habe' },
          { value: 'space', label: 'Ich Unabhängigkeit und meinen eigenen Raum habe' },
          { value: 'both', label: 'Ich Verbindung und Autonomie gleichermaßen habe' },
          { value: 'phase', label: 'Es hängt von der Phase der Beziehung ab' }
        ]
      },
      {
        id: 'a_responsive',
        text: 'Wenn dein Partner beschäftigt ist oder weniger antwortet...',
        type: 'radio',
        options: [
          { value: 'anxious', label: 'Werde ich unruhig und brauche Sicherheit' },
          { value: 'independent', label: 'Genieße ich den Freiraum' },
          { value: 'mixed', label: 'Fühle ich einen Mix – mal Nähe, mal Distanz' },
          { value: 'secure', label: 'Spüre ich keine großen emotionalen Schwankungen' }
        ]
      },
      {
        id: 'a_frequency',
        text: 'Deine ideale Kommunikationsfrequenz mit einem neuen Match...',
        type: 'radio',
        options: [
          { value: 'daily', label: 'Täglich, Guten Morgen/Nacht Nachrichten' },
          { value: 'weekly', label: 'Ein paar Mal die Woche, dafür bedeutungsvoll' },
          { value: 'flexible', label: 'Flexibel – Qualität über Quantität' },
          { value: 'slow', label: 'Langsam und schrittweise Vertrauen aufbauen' }
        ]
      },
      {
        id: 'a_conflict_res',
        text: 'Konfliktlösung bedeutet für dich...',
        type: 'radio',
        options: [
          { value: 'immediate', label: 'Sofort klären, um Nähe wiederherzustellen' },
          { value: 'space_first', label: 'Erst Abstand nehmen, dann rational reden' },
          { value: 'middle_ground', label: 'Einen Mittelweg durch Dialog finden' },
          { value: 'avoid', label: 'Konfrontation vermeiden wenn möglich' }
        ]
      }
    ]
  },
  {
    id: 'values',
    title: 'Werte & No-Gos',
    description: 'Was am wichtigsten ist.',
    questions: [
      {
        id: 'v_priority',
        text: 'Was ist dir bei einem Langzeitpartner am wichtigsten?',
        type: 'multiselect',
        maxSelect: 3,
        options: [
          { value: 'shared_values', label: 'Gemeinsame Werte' },
          { value: 'eq', label: 'Emotionale Intelligenz' },
          { value: 'ambition', label: 'Ehrgeiz/Antrieb' },
          { value: 'kindness', label: 'Freundlichkeit' },
          { value: 'humor', label: 'Humor' },
          { value: 'loyalty', label: 'Loyalität' },
          { value: 'independence', label: 'Unabhängigkeit' },
          { value: 'growth', label: 'Wachstums-Mindset' }
        ]
      },
      {
        id: 'v_kids',
        text: 'Deine Haltung zu Kindern...',
        type: 'radio',
        options: [
          { value: 'yes', label: 'Möchte ich definitiv' },
          { value: 'maybe', label: 'Vielleicht, bin noch unsicher' },
          { value: 'unlikely', label: 'Wahrscheinlich nicht' },
          { value: 'no', label: 'Auf keinen Fall' },
          { value: 'open', label: 'Offen und flexibel' }
        ]
      },
      {
        id: 'v_pol_rel',
        text: 'Politik und Religion in Beziehungen...',
        type: 'radio',
        options: [
          { value: 'match', label: 'Müssen eng übereinstimmen' },
          { value: 'similar', label: 'Sollten ähnlich sein, aber nicht identisch' },
          { value: 'different', label: 'Können abweichen, wenn Respekt da ist' },
          { value: 'not_important', label: 'Nicht wichtig für mich' },
          { value: 'no_discuss', label: 'Diskutiere ich lieber nicht' }
        ]
      },
      {
        id: 'v_finance',
        text: 'Finanzielle Kompatibilität bedeutet...',
        type: 'radio',
        options: [
          { value: 'levels', label: 'Ähnliches Einkommensniveau' },
          { value: 'habits', label: 'Ähnliche Werte/Gewohnheiten sind wichtiger' },
          { value: 'spender', label: 'Einer verdient mehr, aber Ausgaben sind abgesprochen' },
          { value: 'independence', label: 'Finanzielle Unabhängigkeit ist wichtig' },
          { value: 'unimportant', label: 'Nicht so wichtig' }
        ]
      },
      {
        id: 'v_dealbreakers',
        text: 'Was ist ein absolutes No-Go für dich?',
        type: 'multiselect',
        options: [
          { value: 'dishonesty', label: 'Unehrlichkeit' },
          { value: 'communication', label: 'Schlechte Kommunikation' },
          { value: 'goals', label: 'Unterschiedliche Lebensziele' },
          { value: 'addiction', label: 'Suchtprobleme' },
          { value: 'stagnation', label: 'Stillstand/Kein Wachstum' },
          { value: 'disrespect', label: 'Respektlosigkeit' },
          { value: 'unavailable', label: 'Emotionale Unerreichbarkeit' },
          { value: 'none', label: 'Ich bin offen, an den meisten Dingen zu arbeiten' }
        ]
      }
    ]
  },
  {
    id: 'interests',
    title: 'Interessen & Leidenschaften',
    description: 'Was dich antreibt.',
    questions: [
      {
        id: 'i_energy',
        text: 'Was gibt dir in deiner Freizeit Energie?',
        type: 'multiselect',
        maxSelect: 3,
        options: [
          { value: 'creative', label: 'Kreatives (Kunst, Schreiben, Musik)' },
          { value: 'learning', label: 'Lernen (Lesen, Dokus, Kurse)' },
          { value: 'outdoor', label: 'Draußen (Wandern, Natur)' },
          { value: 'sport', label: 'Sport (Yoga, Laufen, Team)' },
          { value: 'gaming', label: 'Gaming/Digitales' },
          { value: 'food', label: 'Essen/Kochen' },
          { value: 'travel', label: 'Reisen/Entdecken' },
          { value: 'volunteer', label: 'Ehrenamt' },
          { value: 'quiet', label: 'Stille Zeit allein (Meditation)' },
          { value: 'social', label: 'Zeit mit engen Freunden' },
          { value: 'hobby', label: 'Hobbys/Sammeln' },
          { value: 'wellness', label: 'Fitness/Wellness' }
        ]
      },
      {
        id: 'i_depth',
        text: 'Wie intensiv beschäftigst du dich mit Interessen?',
        type: 'radio',
        options: [
          { value: 'casual', label: 'Locker: Genieße es, aber nicht zentral' },
          { value: 'moderate', label: 'Moderat: Wichtig, regelmäßige Zeitinvestition' },
          { value: 'passionate', label: 'Leidenschaftlich: Kern meiner Identität' },
          { value: 'varies', label: 'Variiert je nach Interesse' }
        ]
      },
      {
        id: 'i_sharing',
        text: 'Wenn du für etwas brennst...',
        type: 'radio',
        options: [
          { value: 'discuss', label: 'Diskutiere ich Details mit Gleichgesinnten' },
          { value: 'private', label: 'Genieße ich es privat oder mit einer engen Person' },
          { value: 'selective', label: 'Teile ich es nur mit denen, die es verstehen' },
          { value: 'doing', label: 'Rede ich nicht viel, mache es einfach' }
        ]
      },
      {
        id: 'i_learning',
        text: 'Neues lernen...',
        type: 'radio',
        options: [
          { value: 'excited', label: 'Begeistert mich, lerne immer' },
          { value: 'nice', label: 'Nett, aber nicht essentiell' },
          { value: 'expert', label: 'Lieber Experte in wenigen Dingen' },
          { value: 'topic', label: 'Kommt auf das Thema an' }
        ]
      }
    ]
  },
  {
    id: 'communication',
    title: 'Kommunikationsstil',
    description: 'Wie du dich ausdrückst.',
    questions: [
      {
        id: 'c_first_convo',
        text: 'Dein ideales erstes Gespräch nach einem Match...',
        type: 'radio',
        options: [
          { value: 'thoughtful', label: 'Nachdenklich, Tiefe langsam steigern' },
          { value: 'fun', label: 'Spaßig und leicht, Geplänkel' },
          { value: 'deep', label: 'Sofort tiefe Fragen stellen' },
          { value: 'flexible', label: 'Flexibel, sehen was natürlich passiert' }
        ]
      },
      {
        id: 'c_method',
        text: 'Du bevorzugst Kommunikation via...',
        type: 'radio',
        options: [
          { value: 'text', label: 'Text (Zeit zum Nachdenken)' },
          { value: 'phone', label: 'Telefonate' },
          { value: 'video', label: 'Videoanrufe' },
          { value: 'mix', label: 'Ein Mix je nach Situation' }
        ]
      },
      {
        id: 'c_quiet',
        text: 'Wenn dir nicht nach Reden ist...',
        type: 'radio',
        options: [
          { value: 'explain', label: 'Erkläre ich, warum ich Ruhe brauche' },
          { value: 'understand', label: 'Hoffe ich auf Verständnis ohne Worte' },
          { value: 'anxious', label: 'Werde ich nervös, wenn ich nicht antworte' },
          { value: 'respect', label: 'Respektieren andere meist meine Ruhephasen' }
        ]
      },
      {
        id: 'c_redflags',
        text: 'Red Flags im Chat...',
        type: 'multiselect',
        options: [
          { value: 'demand', label: 'Sofortige Antworten fordern' },
          { value: 'memes', label: 'Nur Memes/Emojis' },
          { value: 'mean', label: 'Missverständnisse werden gemein' },
          { value: 'ghosting', label: 'Ghosting' },
          { value: 'lovebomb', label: 'Love-Bombing (zu schnell zu viel)' },
          { value: 'oneword', label: 'Ein-Wort-Antworten' },
          { value: 'ask', label: 'Stellt keine Gegenfragen' },
          { value: 'grammar', label: 'Korrigiert meine Grammatik' }
        ]
      }
    ]
  },
  {
    id: 'love_language',
    title: 'Über mich',
    description: 'Abschließende Gedanken für dein Profil.',
    questions: [
      {
        id: 'll_feel',
        text: 'Wie fühlst du dich am meisten geliebt?',
        type: 'radio',
        options: [
          { value: 'words', label: 'Worte der Anerkennung' },
          { value: 'touch', label: 'Berührung' },
          { value: 'time', label: 'Qualitätszeit' },
          { value: 'acts', label: 'Hilfsbereitschaft' },
          { value: 'gifts', label: 'Geschenke' }
        ]
      },
      {
        id: 'bio',
        text: 'Erzähle kurz etwas über dich',
        type: 'textarea',
        placeholder: 'Was macht dich aus? Was suchst du bei Reveal?'
      }
    ]
  }
];