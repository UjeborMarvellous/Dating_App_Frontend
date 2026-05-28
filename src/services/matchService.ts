import { UserProfile, Message, Trait, ChallengeOption } from "../types";

// Helper: Konvertiert Antworten in numerische Traits (0-100)
export const mapAnswersToTraits = (answers: Record<string, any>): Trait[] => {
  let introversion = 50;
  let creativity = 50;
  let empathy = 50;
  let orderliness = 50;
  let adventure = 50;

  // --- 1. Introversion (Soziale Batterie) ---
  if (answers['p_social_battery'] === 'intimate') introversion += 20;
  if (answers['p_social_battery'] === 'groups') introversion -= 20;
  if (answers['p_new_situations'] === 'think_first') introversion += 10;
  if (answers['c_quiet'] === 'understand') introversion += 10;
  if (answers['a_safety'] === 'space') introversion += 15;
  if (answers['a_safety'] === 'communication') introversion -= 10;
  if (answers['c_method'] === 'text') introversion += 5;
  if (answers['c_method'] === 'video') introversion -= 10;

  // --- 2. Kreativität (Ausdruckskraft) ---
  const interests = answers['i_energy'] || [];
  if (interests.includes('creative')) creativity += 25;
  if (interests.includes('learning')) creativity += 15;
  if (interests.includes('gaming')) creativity += 5;
  if (answers['i_depth'] === 'passionate') creativity += 10;
  const priorities = answers['v_priority'] || [];
  if (priorities.includes('growth')) creativity += 10;

  // --- 3. Empathie (Feingefühl) ---
  if (answers['p_helping'] === 'harmony') empathy += 20;
  if (answers['p_helping'] === 'honest') empathy -= 10; 
  if (answers['p_conflict'] === 'emotional') empathy += 15;
  if (answers['a_conflict_res'] === 'immediate') empathy += 10;
  if (answers['a_conflict_res'] === 'avoid') empathy -= 5;
  if (priorities.includes('kindness') || priorities.includes('eq')) empathy += 20;
  if (answers['v_kids'] === 'yes') empathy += 10;
  if (answers['ll_feel'] === 'words' || answers['ll_feel'] === 'touch') empathy += 5;

  // --- 4. Ordnungssinn (Struktur) ---
  if (answers['p_organization'] === 'structured') orderliness += 30;
  if (answers['p_organization'] === 'flow') orderliness -= 20;
  if (answers['v_finance'] === 'habits' || answers['v_finance'] === 'levels') orderliness += 10;
  if (answers['v_pol_rel'] === 'match') orderliness += 10;
  const dealbreakers = answers['v_dealbreakers'] || [];
  if (dealbreakers.includes('stagnation') || dealbreakers.includes('goals')) orderliness += 15;

  // --- 5. Abenteuer (Entdeckergeist) ---
  if (answers['p_new_situations'] === 'jump_in') adventure += 30;
  if (answers['p_new_situations'] === 'think_first') adventure -= 10;
  if (interests.includes('travel') || interests.includes('outdoor') || interests.includes('sport')) adventure += 20;
  if (interests.includes('quiet')) adventure -= 10;
  if (answers['i_learning'] === 'excited') adventure += 15;
  if (answers['i_learning'] === 'expert') adventure -= 5;

  const clamp = (n: number) => Math.max(0, Math.min(100, n));

  return [
    { name: "Introversion", value: clamp(introversion), description: "Soziale Batterie" },
    { name: "Kreativität", value: clamp(creativity), description: "Ausdruckskraft" },
    { name: "Empathie", value: clamp(empathy), description: "Feingefühl" },
    { name: "Ordnungssinn", value: clamp(orderliness), description: "Struktur" },
    { name: "Abenteuer", value: clamp(adventure), description: "Entdeckergeist" },
  ];
};

// --- TEIL-BERECHNUNGEN FÜR DIE UI ---

export const calculateAnswerSimilarityOnly = (userA: UserProfile, userB: UserProfile): number => {
    if (!userA.onboardingAnswers || !userB.onboardingAnswers) return 50;
    
    const answersA = userA.onboardingAnswers;
    const answersB = userB.onboardingAnswers;

    const SCORABLE_KEYS = [
        'p_new_situations', 'p_organization', 'p_social_battery', 'p_conflict', 'p_helping',
        'a_safety', 'a_responsive', 'a_frequency', 'a_conflict_res',
        'v_kids', 'v_pol_rel', 'v_finance', 
        'i_depth', 'i_sharing', 'i_learning',
        'c_first_convo', 'c_method', 'c_quiet',
        'll_feel'
    ];

    const ARRAY_CONFIG = [
        { key: 'v_priority', pointsPerMatch: 0.5, maxPoints: 1.5 },
        { key: 'v_dealbreakers', pointsPerMatch: 0.5, maxPoints: 1.0 },
        { key: 'i_energy', pointsPerMatch: 0.3, maxPoints: 1.0 },
        { key: 'c_redflags', pointsPerMatch: 0.3, maxPoints: 1.0 }
    ];

    let totalPoints = 0;
    let maxPossiblePoints = 0;

    SCORABLE_KEYS.forEach(key => {
        const valA = answersA[key];
        const valB = answersB[key];
        if (valA && valB) {
            maxPossiblePoints += 1;
            if (valA === valB) totalPoints += 1;
        }
    });

    ARRAY_CONFIG.forEach(config => {
        const arrA = (answersA[config.key] || []) as string[];
        const arrB = (answersB[config.key] || []) as string[];
        if (arrA.length > 0 || arrB.length > 0) {
            maxPossiblePoints += config.maxPoints;
            const commonCount = arrA.filter(x => arrB.includes(x)).length;
            totalPoints += Math.min(config.maxPoints, commonCount * config.pointsPerMatch);
        }
    });

    return maxPossiblePoints === 0 ? 0 : (totalPoints / maxPossiblePoints) * 100;
};

export const calculateTraitSimilarityOnly = (userA: UserProfile, userB: UserProfile): number => {
    if (!userA.traits || !userB.traits) return 50;
    let totalDiff = 0;
    let traitCount = 0;

    userA.traits.forEach(traitA => {
        const traitB = userB.traits.find(t => t.name === traitA.name);
        if (traitB) {
            totalDiff += Math.abs(traitA.value - traitB.value);
            traitCount++;
        }
    });

    return traitCount > 0 ? Math.max(0, 100 - (totalDiff / traitCount)) : 50;
};

// Helper: Berechnet die Daten für das neue Kompatibilitäts-Radar
export const getMatchRadarData = (userA: UserProfile, userB: UserProfile) => {
    const answersA = userA.onboardingAnswers || {};
    const answersB = userB.onboardingAnswers || {};

    const calculateCategoryScore = (keys: string[], arrayKeys: {key: string, max: number}[]) => {
        let points = 0;
        let max = 0;

        // Single Choice
        keys.forEach(k => {
            if (answersA[k] && answersB[k]) {
                max += 1;
                if (answersA[k] === answersB[k]) points += 1;
            }
        });

        // Multi Select
        arrayKeys.forEach(conf => {
            const arrA = (answersA[conf.key] || []) as string[];
            const arrB = (answersB[conf.key] || []) as string[];
            if (arrA.length > 0 || arrB.length > 0) {
                max += conf.max;
                const common = arrA.filter(x => arrB.includes(x)).length;
                // Simple 0.5 pts per match logic locally for chart
                points += Math.min(conf.max, common * 0.5);
            }
        });

        return max === 0 ? 50 : Math.round((points / max) * 100);
    };

    // 1. Persönlichkeit (Traits)
    const scoreTraits = calculateTraitSimilarityOnly(userA, userB);

    // 2. Werte (Hard Facts)
    const scoreValues = calculateCategoryScore(
        ['v_kids', 'v_pol_rel', 'v_finance'], 
        [{ key: 'v_priority', max: 1.5 }, { key: 'v_dealbreakers', max: 1.0 }]
    );

    // 3. Bindung (Attachment)
    const scoreAttachment = calculateCategoryScore(
        ['a_safety', 'a_responsive', 'a_frequency', 'a_conflict_res'], 
        []
    );

    // 4. Lifestyle & Interessen
    const scoreLifestyle = calculateCategoryScore(
        ['p_new_situations', 'p_organization', 'p_social_battery', 'i_depth', 'i_sharing', 'i_learning'], 
        [{ key: 'i_energy', max: 1.0 }]
    );

    // 5. Kommunikation & Love Language
    const scoreComm = calculateCategoryScore(
        ['c_first_convo', 'c_method', 'c_quiet', 'll_feel'], 
        [{ key: 'c_redflags', max: 1.0 }]
    );

    return [
        { subject: 'Persönlichkeit', value: scoreTraits, fullMark: 100 },
        { subject: 'Werte', value: scoreValues, fullMark: 100 },
        { subject: 'Bindung', value: scoreAttachment, fullMark: 100 },
        { subject: 'Lifestyle', value: scoreLifestyle, fullMark: 100 },
        { subject: 'Kommunikation', value: scoreComm, fullMark: 100 },
    ];
};

// Helper: Hybrid Match-Algorithmus (0-100%)
export const calculateTraitSimilarity = (userA: UserProfile, userB: UserProfile): number => {
    const answerPercent = calculateAnswerSimilarityOnly(userA, userB);
    const traitPercent = calculateTraitSimilarityOnly(userA, userB);

    const finalScore = (answerPercent * 0.5) + (traitPercent * 0.5);
    return Math.round(finalScore);
};

export const batchCalculateCompatibility = async (currentUser: UserProfile, candidates: UserProfile[]): Promise<UserProfile[]> => {
    return candidates.map((c) => {
        const score = calculateTraitSimilarity(currentUser, c);

        if (currentUser.coordinates && c.coordinates && currentUser.maxDistance && currentUser.maxDistance > 0) {
            const dist = calculateDistance(currentUser.coordinates, c.coordinates);
            if (dist > currentUser.maxDistance) {
                return { ...c, matchPercentage: 0 }; 
            }
        }

        return { ...c, matchPercentage: score };
    })
    .filter(c => c.matchPercentage > 0) 
    .sort((a, b) => b.matchPercentage - a.matchPercentage);
};

// Calculate distance in km between two coordinates (Haversine formula)
export const calculateDistance = (coord1: { lat: number, lng: number }, coord2: { lat: number, lng: number }): number => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(coord2.lat - coord1.lat);
    const dLng = deg2rad(coord2.lng - coord1.lng);
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(deg2rad(coord1.lat)) * Math.cos(deg2rad(coord2.lat)) * 
        Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const d = R * c; // Distance in km
    return d;
};

const deg2rad = (deg: number): number => {
  return deg * (Math.PI/180);
};

// STATIC FALLBACK DATA
const ICEBREAKERS = [
  "Was ist eine Kleinigkeit, die dich heute zum Lächeln gebracht hat?",
  "Ich habe bemerkt, dass wir beide ruhige Orte mögen. Wo tankst du am liebsten auf?",
  "Welches Buch oder welcher Film hat deine Sicht auf die Welt am meisten verändert?",
  "Wenn du einen ganzen Tag nur für dich hättest, ohne Verpflichtungen, wie sähe er aus?",
  "Was ist ein Hobby oder Interesse von dir, von dem die meisten Leute überrascht wären?",
  "Bist du eher ein Fan von tiefgründigen Gesprächen bei Nacht oder produktiven Vormittagen?",
  "Was war der schönste Ort, an dem du je warst, und warum?"
];

const DEEP_QUESTIONS = [
  "Welche Erinnerung besuchst du oft im Gedanken?",
  "Wie sieht dein perfekter ruhiger Morgen aus?",
  "Was hast du auf die harte Tour gelernt?",
  "Was bedeutet 'Zuhause' für dich?",
  "Welche Eigenschaft schätzt du an anderen am meisten?",
  "Gibt es etwas, das du schon lange tun wolltest, es aber noch nicht gewagt hast?"
];

const CHALLENGES: ChallengeOption[] = [
  // Image Challenges
  { text: "Schicke ein Foto deiner aktuellen Aussicht.", type: "image" },
  { text: "Zeig mir dein aktuelles Lieblingsgetränk.", type: "image" },
  { text: "Welches Buch liest du gerade? Zeig mir das Cover.", type: "image" },
  { text: "Was ist dein Lieblings-Gegenstand in deinem Zimmer?", type: "image" },
  
  // Audio Challenges
  { text: "Sprachnachricht: Summe 10 Sekunden deinen absoluten Lieblingssong.", type: "audio" },
  { text: "Erzähle mir in 15 Sekunden deinen schlechtesten Flachwitz.", type: "audio" },
  { text: "Imitiere ein Tier deiner Wahl. Ich muss raten, welches es ist!", type: "audio" },
  { text: "Flüstere mir ein Geheimnis, das eigentlich keines ist.", type: "audio" },
  
  // Text Challenges
  { text: "Zwei Wahrheiten und eine Lüge. Ich muss raten, was gelogen ist!", type: "text" },
  { text: "Beschreibe deinen perfekten Sonntag in nur drei Worten.", type: "text" },
  { text: "Wenn du jetzt sofort an einen beliebigen Ort reisen könntest, welcher wäre das?", type: "text" },
  { text: "Was war das Peinlichste, das dir diese Woche passiert ist?", type: "text" }
];

export const generateIceBreaker = async (userA: UserProfile, userB: UserProfile): Promise<string> => {
  const index = Math.floor(Math.random() * ICEBREAKERS.length);
  return ICEBREAKERS[index];
};

export const generateDeepQuestionOptions = async (userA: UserProfile, userB: UserProfile): Promise<string[]> => {
  // Return a random selection of 3 questions
  return [...DEEP_QUESTIONS].sort(() => 0.5 - Math.random()).slice(0, 3);
};

export const generateChallengeOptions = async (userA: UserProfile, userB: UserProfile): Promise<ChallengeOption[]> => {
  // Return a random selection of 3 challenges
  return [...CHALLENGES].sort(() => 0.5 - Math.random()).slice(0, 3);
};

export const generateProfileTags = async (answers: Record<string, any>): Promise<string[]> => {
    const raw = answers['i_energy'] || [];
    return raw.map((val: string) => val.charAt(0).toUpperCase() + val.slice(1)).slice(0, 6);
};

export const analyzeCompatibility = async (userA: UserProfile, userB: UserProfile): Promise<string> => {
    const score = calculateTraitSimilarity(userA, userB);
    if (score > 80) return "Ihr habt eine außergewöhnlich hohe Übereinstimmung in euren Werten und Interessen.";
    if (score > 60) return "Eure Gemeinsamkeiten bilden eine solide Basis für tiefe Gespräche.";
    return "Es gibt interessante Anknüpfungspunkte, die es zu entdecken lohnt.";
};

export const generateChatResponse = async (partnerProfile: UserProfile, chatHistory: Message[], lastMessage: Message): Promise<string> => {
    return "Das ist interessant. Erzähl mir mehr darüber.";
};

export const validateLocationWithMaps = async (locationQuery: string): Promise<{ formattedAddress: string | null, mapLink?: string, lat?: number, lon?: number }> => {
    try {
        // limit=1, addressdetails=1 for city extraction
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(locationQuery)}&countrycodes=de`);
        const data = await response.json();
        
        if (data && data.length > 0) {
            const bestMatch = data[0];
            const addr = bestMatch.address;
            const cityName = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || bestMatch.display_name.split(',')[0];

            return {
                formattedAddress: cityName,
                mapLink: `https://www.openstreetmap.org/?mlat=${bestMatch.lat}&mlon=${bestMatch.lon}#map=12/${bestMatch.lat}/${bestMatch.lon}`,
                lat: parseFloat(bestMatch.lat),
                lon: parseFloat(bestMatch.lon)
            };
        }
    } catch (e) {
        console.error("Geocoding error:", e);
    }
    return { formattedAddress: null, mapLink: undefined };
};