import { OnboardingSection } from './types';

export const INITIAL_POINTS = 50;
export const UNLOCK_COST = 25;
export const REVEAL_BUILD_ID = '0x536c65657079536861643077'; // Internal signature

// Mirrors Backend/workers-api/src/lib/xp.ts (legacy parity values).
// Local copy so the FE can show optimistic +XP animations before the server
// xp envelope arrives. Do not change without product sign-off.
export const XP_REWARDS = {
  text: 10,
  audio: 10,
  image: 25,
  deep_question_send: 0,
  challenge_send: 0,
  deep_question_answered: 30,
  challenge_verified: 30,
} as const;

// Identity defaults intentionally empty (A11): user must actively pick.
export const DEFAULT_ONBOARDING_ANSWERS: Record<string, any> = {
  p_new_situations: 'mixed',
  p_organization: 'flow',
  social_battery: 'varies',
  conflict: 'situational',
  helping: 'balanced',

  looking_for: [],

  a_safety: 'both',
  a_responsive: 'secure',
  a_frequency: 'flexible',
  a_conflict_res: 'middle_ground',

  v_priority: [],
  v_kids: 'open',
  v_pol_rel: 'similar',
  v_finance: 'habits',
  v_dealbreakers: [],

  i_energy: [],
  i_depth: 'moderate',
  i_sharing: 'private',
  i_learning: 'topic',

  c_first_convo: 'flexible',
  c_method: 'text',
  c_quiet: 'understand',
  c_redflags: [],

  ll_feel: 'words',
  age_range: { min: 18, max: 40 },
  loc_distance: 50,
  fact_1: '',
  fact_2: '',
  fact_3: '',
  bio: '',
};

// Onboarding step bank. `text`, `placeholder`, and option `label` fields contain
// i18n keys (resolved at render time) so the question bank ships in DE + EN.
const QB = 'onboarding.questionBank';

export const ONBOARDING_STEPS: OnboardingSection[] = [
  {
    id: 'welcome',
    title: `${QB}.sections.welcome.title`,
    description: `${QB}.sections.welcome.description`,
    questions: [
      { id: 'name', text: `${QB}.name.text`, type: 'text', placeholder: `${QB}.name.placeholder` },
      { id: 'age', text: `${QB}.age.text`, type: 'number', min: 18, max: 99, placeholder: `${QB}.age.placeholder` },
    ],
  },
  {
    id: 'identity',
    title: `${QB}.sections.identity.title`,
    description: `${QB}.sections.identity.description`,
    questions: [
      {
        id: 'gender',
        text: `${QB}.gender.text`,
        type: 'radio',
        options: [
          { value: 'man', label: `${QB}.gender.options.man` },
          { value: 'woman', label: `${QB}.gender.options.woman` },
          { value: 'diverse', label: `${QB}.gender.options.diverse` },
        ],
      },
      {
        id: 'looking_for',
        text: `${QB}.looking_for.text`,
        type: 'multiselect',
        options: [
          { value: 'man', label: `${QB}.looking_for.options.man` },
          { value: 'woman', label: `${QB}.looking_for.options.woman` },
          { value: 'diverse', label: `${QB}.looking_for.options.diverse` },
        ],
      },
      { id: 'queer_mode', text: `${QB}.queer_mode.text`, type: 'switch' },
      { id: 'age_range', text: `${QB}.age_range.text`, type: 'range', min: 18, max: 99 },
    ],
  },
  {
    id: 'location_pref',
    title: `${QB}.sections.location_pref.title`,
    description: `${QB}.sections.location_pref.description`,
    questions: [
      { id: 'loc_city', text: `${QB}.loc_city.text`, type: 'location', placeholder: `${QB}.loc_city.placeholder` },
      { id: 'loc_distance', text: `${QB}.loc_distance.text`, type: 'range', min: 0, max: 500 },
    ],
  },
  {
    id: 'attachment',
    title: `${QB}.sections.attachment.title`,
    description: `${QB}.sections.attachment.description`,
    questions: [
      {
        id: 'a_safety',
        text: `${QB}.a_safety.text`,
        type: 'radio',
        options: [
          { value: 'communication', label: `${QB}.a_safety.options.communication` },
          { value: 'space', label: `${QB}.a_safety.options.space` },
          { value: 'both', label: `${QB}.a_safety.options.both` },
          { value: 'phase', label: `${QB}.a_safety.options.phase` },
        ],
      },
      {
        id: 'a_responsive',
        text: `${QB}.a_responsive.text`,
        type: 'radio',
        options: [
          { value: 'anxious', label: `${QB}.a_responsive.options.anxious` },
          { value: 'independent', label: `${QB}.a_responsive.options.independent` },
          { value: 'mixed', label: `${QB}.a_responsive.options.mixed` },
          { value: 'secure', label: `${QB}.a_responsive.options.secure` },
        ],
      },
      {
        id: 'a_frequency',
        text: `${QB}.a_frequency.text`,
        type: 'radio',
        options: [
          { value: 'daily', label: `${QB}.a_frequency.options.daily` },
          { value: 'weekly', label: `${QB}.a_frequency.options.weekly` },
          { value: 'flexible', label: `${QB}.a_frequency.options.flexible` },
          { value: 'slow', label: `${QB}.a_frequency.options.slow` },
        ],
      },
      {
        id: 'a_conflict_res',
        text: `${QB}.a_conflict_res.text`,
        type: 'radio',
        options: [
          { value: 'immediate', label: `${QB}.a_conflict_res.options.immediate` },
          { value: 'space_first', label: `${QB}.a_conflict_res.options.space_first` },
          { value: 'middle_ground', label: `${QB}.a_conflict_res.options.middle_ground` },
          { value: 'avoid', label: `${QB}.a_conflict_res.options.avoid` },
        ],
      },
    ],
  },
  {
    id: 'values',
    title: `${QB}.sections.values.title`,
    description: `${QB}.sections.values.description`,
    questions: [
      {
        id: 'v_priority',
        text: `${QB}.v_priority.text`,
        type: 'multiselect',
        maxSelect: 3,
        options: [
          { value: 'shared_values', label: `${QB}.v_priority.options.shared_values` },
          { value: 'eq', label: `${QB}.v_priority.options.eq` },
          { value: 'ambition', label: `${QB}.v_priority.options.ambition` },
          { value: 'kindness', label: `${QB}.v_priority.options.kindness` },
          { value: 'humor', label: `${QB}.v_priority.options.humor` },
          { value: 'loyalty', label: `${QB}.v_priority.options.loyalty` },
          { value: 'independence', label: `${QB}.v_priority.options.independence` },
          { value: 'growth', label: `${QB}.v_priority.options.growth` },
        ],
      },
      {
        id: 'v_kids',
        text: `${QB}.v_kids.text`,
        type: 'radio',
        options: [
          { value: 'yes', label: `${QB}.v_kids.options.yes` },
          { value: 'maybe', label: `${QB}.v_kids.options.maybe` },
          { value: 'unlikely', label: `${QB}.v_kids.options.unlikely` },
          { value: 'no', label: `${QB}.v_kids.options.no` },
          { value: 'open', label: `${QB}.v_kids.options.open` },
        ],
      },
      {
        id: 'v_pol_rel',
        text: `${QB}.v_pol_rel.text`,
        type: 'radio',
        options: [
          { value: 'match', label: `${QB}.v_pol_rel.options.match` },
          { value: 'similar', label: `${QB}.v_pol_rel.options.similar` },
          { value: 'different', label: `${QB}.v_pol_rel.options.different` },
          { value: 'not_important', label: `${QB}.v_pol_rel.options.not_important` },
          { value: 'no_discuss', label: `${QB}.v_pol_rel.options.no_discuss` },
        ],
      },
      {
        id: 'v_finance',
        text: `${QB}.v_finance.text`,
        type: 'radio',
        options: [
          { value: 'levels', label: `${QB}.v_finance.options.levels` },
          { value: 'habits', label: `${QB}.v_finance.options.habits` },
          { value: 'spender', label: `${QB}.v_finance.options.spender` },
          { value: 'independence', label: `${QB}.v_finance.options.independence` },
          { value: 'unimportant', label: `${QB}.v_finance.options.unimportant` },
        ],
      },
      {
        id: 'v_dealbreakers',
        text: `${QB}.v_dealbreakers.text`,
        type: 'multiselect',
        options: [
          { value: 'dishonesty', label: `${QB}.v_dealbreakers.options.dishonesty` },
          { value: 'communication', label: `${QB}.v_dealbreakers.options.communication` },
          { value: 'goals', label: `${QB}.v_dealbreakers.options.goals` },
          { value: 'addiction', label: `${QB}.v_dealbreakers.options.addiction` },
          { value: 'stagnation', label: `${QB}.v_dealbreakers.options.stagnation` },
          { value: 'disrespect', label: `${QB}.v_dealbreakers.options.disrespect` },
          { value: 'unavailable', label: `${QB}.v_dealbreakers.options.unavailable` },
          { value: 'none', label: `${QB}.v_dealbreakers.options.none` },
        ],
      },
    ],
  },
  {
    id: 'interests',
    title: `${QB}.sections.interests.title`,
    description: `${QB}.sections.interests.description`,
    questions: [
      {
        id: 'i_energy',
        text: `${QB}.i_energy.text`,
        type: 'multiselect',
        maxSelect: 3,
        options: [
          { value: 'creative', label: `${QB}.i_energy.options.creative` },
          { value: 'learning', label: `${QB}.i_energy.options.learning` },
          { value: 'outdoor', label: `${QB}.i_energy.options.outdoor` },
          { value: 'sport', label: `${QB}.i_energy.options.sport` },
          { value: 'gaming', label: `${QB}.i_energy.options.gaming` },
          { value: 'food', label: `${QB}.i_energy.options.food` },
          { value: 'travel', label: `${QB}.i_energy.options.travel` },
          { value: 'volunteer', label: `${QB}.i_energy.options.volunteer` },
          { value: 'quiet', label: `${QB}.i_energy.options.quiet` },
          { value: 'social', label: `${QB}.i_energy.options.social` },
          { value: 'hobby', label: `${QB}.i_energy.options.hobby` },
          { value: 'wellness', label: `${QB}.i_energy.options.wellness` },
        ],
      },
      {
        id: 'i_depth',
        text: `${QB}.i_depth.text`,
        type: 'radio',
        options: [
          { value: 'casual', label: `${QB}.i_depth.options.casual` },
          { value: 'moderate', label: `${QB}.i_depth.options.moderate` },
          { value: 'passionate', label: `${QB}.i_depth.options.passionate` },
          { value: 'varies', label: `${QB}.i_depth.options.varies` },
        ],
      },
      {
        id: 'i_sharing',
        text: `${QB}.i_sharing.text`,
        type: 'radio',
        options: [
          { value: 'discuss', label: `${QB}.i_sharing.options.discuss` },
          { value: 'private', label: `${QB}.i_sharing.options.private` },
          { value: 'selective', label: `${QB}.i_sharing.options.selective` },
          { value: 'doing', label: `${QB}.i_sharing.options.doing` },
        ],
      },
      {
        id: 'i_learning',
        text: `${QB}.i_learning.text`,
        type: 'radio',
        options: [
          { value: 'excited', label: `${QB}.i_learning.options.excited` },
          { value: 'nice', label: `${QB}.i_learning.options.nice` },
          { value: 'expert', label: `${QB}.i_learning.options.expert` },
          { value: 'topic', label: `${QB}.i_learning.options.topic` },
        ],
      },
    ],
  },
  {
    id: 'communication',
    title: `${QB}.sections.communication.title`,
    description: `${QB}.sections.communication.description`,
    questions: [
      {
        id: 'c_first_convo',
        text: `${QB}.c_first_convo.text`,
        type: 'radio',
        options: [
          { value: 'thoughtful', label: `${QB}.c_first_convo.options.thoughtful` },
          { value: 'fun', label: `${QB}.c_first_convo.options.fun` },
          { value: 'deep', label: `${QB}.c_first_convo.options.deep` },
          { value: 'flexible', label: `${QB}.c_first_convo.options.flexible` },
        ],
      },
      {
        id: 'c_method',
        text: `${QB}.c_method.text`,
        type: 'radio',
        options: [
          { value: 'text', label: `${QB}.c_method.options.text` },
          { value: 'phone', label: `${QB}.c_method.options.phone` },
          { value: 'video', label: `${QB}.c_method.options.video` },
          { value: 'mix', label: `${QB}.c_method.options.mix` },
        ],
      },
      {
        id: 'c_quiet',
        text: `${QB}.c_quiet.text`,
        type: 'radio',
        options: [
          { value: 'explain', label: `${QB}.c_quiet.options.explain` },
          { value: 'understand', label: `${QB}.c_quiet.options.understand` },
          { value: 'anxious', label: `${QB}.c_quiet.options.anxious` },
          { value: 'respect', label: `${QB}.c_quiet.options.respect` },
        ],
      },
      {
        id: 'c_redflags',
        text: `${QB}.c_redflags.text`,
        type: 'multiselect',
        options: [
          { value: 'demand', label: `${QB}.c_redflags.options.demand` },
          { value: 'memes', label: `${QB}.c_redflags.options.memes` },
          { value: 'mean', label: `${QB}.c_redflags.options.mean` },
          { value: 'ghosting', label: `${QB}.c_redflags.options.ghosting` },
          { value: 'lovebomb', label: `${QB}.c_redflags.options.lovebomb` },
          { value: 'oneword', label: `${QB}.c_redflags.options.oneword` },
          { value: 'ask', label: `${QB}.c_redflags.options.ask` },
          { value: 'grammar', label: `${QB}.c_redflags.options.grammar` },
        ],
      },
    ],
  },
  {
    id: 'love_language',
    title: `${QB}.sections.love_language.title`,
    description: `${QB}.sections.love_language.description`,
    questions: [
      {
        id: 'll_feel',
        text: `${QB}.ll_feel.text`,
        type: 'radio',
        options: [
          { value: 'words', label: `${QB}.ll_feel.options.words` },
          { value: 'touch', label: `${QB}.ll_feel.options.touch` },
          { value: 'time', label: `${QB}.ll_feel.options.time` },
          { value: 'acts', label: `${QB}.ll_feel.options.acts` },
          { value: 'gifts', label: `${QB}.ll_feel.options.gifts` },
        ],
      },
      { id: 'bio', text: `${QB}.bio.text`, type: 'textarea', placeholder: `${QB}.bio.placeholder` },
    ],
  },
];
