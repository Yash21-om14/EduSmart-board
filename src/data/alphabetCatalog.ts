export type AlphabetScript = 'english' | 'hindi';
export type AlphabetGroup = 'alphabet' | 'swar' | 'vyanjan';

export type AlphabetArtKind =
  | 'apple'
  | 'ball'
  | 'cat'
  | 'dog'
  | 'elephant'
  | 'fish'
  | 'grapes'
  | 'house'
  | 'icecream'
  | 'jug'
  | 'kite'
  | 'lion'
  | 'moon'
  | 'nest'
  | 'orange'
  | 'parrot'
  | 'queen'
  | 'rabbit'
  | 'sun'
  | 'tree'
  | 'umbrella'
  | 'van'
  | 'watch'
  | 'xylophone'
  | 'yacht'
  | 'zebra'
  | 'pomegranate'
  | 'mango'
  | 'tamarind'
  | 'sugarcane'
  | 'owl'
  | 'wool'
  | 'sage'
  | 'shoe'
  | 'glasses'
  | 'mortar'
  | 'flower'
  | 'morning'
  | 'pigeon'
  | 'flowerpot'
  | 'spoon'
  | 'ship'
  | 'flag'
  | 'tomato'
  | 'cart'
  | 'damaru'
  | 'drum'
  | 'arrow'
  | 'watermelon'
  | 'thermos'
  | 'inkpot'
  | 'bow'
  | 'tap'
  | 'fruitbowl'
  | 'duck'
  | 'bear'
  | 'yajna'
  | 'chariot'
  | 'top'
  | 'forest'
  | 'turnip'
  | 'hexagon'
  | 'shield'
  | 'trident'
  | 'scholar'
  | 'blank_gem';

export interface AlphabetItem {
  id: string;
  script: AlphabetScript;
  group: AlphabetGroup;
  letter: string;
  secondary?: string;
  word: string;
  meaning: string;
  spokenPhrase: string;
  artKind: AlphabetArtKind;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

const PALETTES = [
  { primary: '#EF4444', secondary: '#FB7185', accent: '#FEF2F2' },
  { primary: '#3B82F6', secondary: '#38BDF8', accent: '#EFF6FF' },
  { primary: '#10B981', secondary: '#34D399', accent: '#ECFDF5' },
  { primary: '#F59E0B', secondary: '#FBBF24', accent: '#FFFBEB' },
  { primary: '#8B5CF6', secondary: '#A78BFA', accent: '#F5F3FF' },
  { primary: '#EC4899', secondary: '#F472B6', accent: '#FDF2F8' },
  { primary: '#06B6D4', secondary: '#22D3EE', accent: '#ECFEFF' },
  { primary: '#F97316', secondary: '#FB923C', accent: '#FFF7ED' },
];

function pal(idx: number) {
  return PALETTES[idx % PALETTES.length];
}

export const ENGLISH_ALPHABET_ITEMS: AlphabetItem[] = [
  { id: 'en-A', script: 'english', group: 'alphabet', letter: 'A', secondary: 'a', word: 'Apple', meaning: 'Red Fruit', spokenPhrase: 'A for Apple', artKind: 'apple', colors: pal(0) },
  { id: 'en-B', script: 'english', group: 'alphabet', letter: 'B', secondary: 'b', word: 'Ball', meaning: 'Bouncing Toy', spokenPhrase: 'B for Ball', artKind: 'ball', colors: pal(1) },
  { id: 'en-C', script: 'english', group: 'alphabet', letter: 'C', secondary: 'c', word: 'Cat', meaning: 'Cute Pet', spokenPhrase: 'C for Cat', artKind: 'cat', colors: pal(3) },
  { id: 'en-D', script: 'english', group: 'alphabet', letter: 'D', secondary: 'd', word: 'Dog', meaning: 'Friendly Puppy', spokenPhrase: 'D for Dog', artKind: 'dog', colors: pal(7) },
  { id: 'en-E', script: 'english', group: 'alphabet', letter: 'E', secondary: 'e', word: 'Elephant', meaning: 'Gentle Giant', spokenPhrase: 'E for Elephant', artKind: 'elephant', colors: pal(6) },
  { id: 'en-F', script: 'english', group: 'alphabet', letter: 'F', secondary: 'f', word: 'Fish', meaning: 'Swims in Water', spokenPhrase: 'F for Fish', artKind: 'fish', colors: pal(1) },
  { id: 'en-G', script: 'english', group: 'alphabet', letter: 'G', secondary: 'g', word: 'Grapes', meaning: 'Sweet Bunch', spokenPhrase: 'G for Grapes', artKind: 'grapes', colors: pal(4) },
  { id: 'en-H', script: 'english', group: 'alphabet', letter: 'H', secondary: 'h', word: 'House', meaning: 'Sweet Home', spokenPhrase: 'H for House', artKind: 'house', colors: pal(0) },
  { id: 'en-I', script: 'english', group: 'alphabet', letter: 'I', secondary: 'i', word: 'Ice Cream', meaning: 'Cold Treat', spokenPhrase: 'I for Ice Cream', artKind: 'icecream', colors: pal(5) },
  { id: 'en-J', script: 'english', group: 'alphabet', letter: 'J', secondary: 'j', word: 'Jug', meaning: 'Water Pitcher', spokenPhrase: 'J for Jug', artKind: 'jug', colors: pal(6) },
  { id: 'en-K', script: 'english', group: 'alphabet', letter: 'K', secondary: 'k', word: 'Kite', meaning: 'Flies in Sky', spokenPhrase: 'K for Kite', artKind: 'kite', colors: pal(2) },
  { id: 'en-L', script: 'english', group: 'alphabet', letter: 'L', secondary: 'l', word: 'Lion', meaning: 'King of Jungle', spokenPhrase: 'L for Lion', artKind: 'lion', colors: pal(3) },
  { id: 'en-M', script: 'english', group: 'alphabet', letter: 'M', secondary: 'm', word: 'Moon', meaning: 'Night Sky', spokenPhrase: 'M for Moon', artKind: 'moon', colors: pal(4) },
  { id: 'en-N', script: 'english', group: 'alphabet', letter: 'N', secondary: 'n', word: 'Nest', meaning: 'Bird Home', spokenPhrase: 'N for Nest', artKind: 'nest', colors: pal(7) },
  { id: 'en-O', script: 'english', group: 'alphabet', letter: 'O', secondary: 'o', word: 'Orange', meaning: 'Citrus Fruit', spokenPhrase: 'O for Orange', artKind: 'orange', colors: pal(7) },
  { id: 'en-P', script: 'english', group: 'alphabet', letter: 'P', secondary: 'p', word: 'Parrot', meaning: 'Green Bird', spokenPhrase: 'P for Parrot', artKind: 'parrot', colors: pal(2) },
  { id: 'en-Q', script: 'english', group: 'alphabet', letter: 'Q', secondary: 'q', word: 'Queen', meaning: 'Royal Crown', spokenPhrase: 'Q for Queen', artKind: 'queen', colors: pal(4) },
  { id: 'en-R', script: 'english', group: 'alphabet', letter: 'R', secondary: 'r', word: 'Rabbit', meaning: 'Fluffy Bunny', spokenPhrase: 'R for Rabbit', artKind: 'rabbit', colors: pal(5) },
  { id: 'en-S', script: 'english', group: 'alphabet', letter: 'S', secondary: 's', word: 'Sun', meaning: 'Bright Star', spokenPhrase: 'S for Sun', artKind: 'sun', colors: pal(3) },
  { id: 'en-T', script: 'english', group: 'alphabet', letter: 'T', secondary: 't', word: 'Tree', meaning: 'Green Leaves', spokenPhrase: 'T for Tree', artKind: 'tree', colors: pal(2) },
  { id: 'en-U', script: 'english', group: 'alphabet', letter: 'U', secondary: 'u', word: 'Umbrella', meaning: 'Rain Shield', spokenPhrase: 'U for Umbrella', artKind: 'umbrella', colors: pal(1) },
  { id: 'en-V', script: 'english', group: 'alphabet', letter: 'V', secondary: 'v', word: 'Van', meaning: 'School Van', spokenPhrase: 'V for Van', artKind: 'van', colors: pal(3) },
  { id: 'en-W', script: 'english', group: 'alphabet', letter: 'W', secondary: 'w', word: 'Watch', meaning: 'Tells Time', spokenPhrase: 'W for Watch', artKind: 'watch', colors: pal(6) },
  { id: 'en-X', script: 'english', group: 'alphabet', letter: 'X', secondary: 'x', word: 'Xylophone', meaning: 'Music Bars', spokenPhrase: 'X for Xylophone', artKind: 'xylophone', colors: pal(5) },
  { id: 'en-Y', script: 'english', group: 'alphabet', letter: 'Y', secondary: 'y', word: 'Yacht', meaning: 'Sail Boat', spokenPhrase: 'Y for Yacht', artKind: 'yacht', colors: pal(1) },
  { id: 'en-Z', script: 'english', group: 'alphabet', letter: 'Z', secondary: 'z', word: 'Zebra', meaning: 'Striped Animal', spokenPhrase: 'Z for Zebra', artKind: 'zebra', colors: pal(4) },
];

export const HINDI_ALPHABET_ITEMS: AlphabetItem[] = [
  // स्वर (Swar)
  { id: 'hi-अ', script: 'hindi', group: 'swar', letter: 'अ', word: 'अनार', meaning: 'Anar · Pomegranate', spokenPhrase: 'अ से अनार', artKind: 'pomegranate', colors: pal(0) },
  { id: 'hi-आ', script: 'hindi', group: 'swar', letter: 'आ', word: 'आम', meaning: 'Aam · Mango', spokenPhrase: 'आ से आम', artKind: 'mango', colors: pal(3) },
  { id: 'hi-इ', script: 'hindi', group: 'swar', letter: 'इ', word: 'इमली', meaning: 'Imli · Tamarind', spokenPhrase: 'इ से इमली', artKind: 'tamarind', colors: pal(7) },
  { id: 'hi-ई', script: 'hindi', group: 'swar', letter: 'ई', word: 'ईख', meaning: 'Eekh · Sugarcane', spokenPhrase: 'ई से ईख', artKind: 'sugarcane', colors: pal(2) },
  { id: 'hi-उ', script: 'hindi', group: 'swar', letter: 'उ', word: 'उल्लू', meaning: 'Ullu · Owl', spokenPhrase: 'उ से उल्लू', artKind: 'owl', colors: pal(4) },
  { id: 'hi-ऊ', script: 'hindi', group: 'swar', letter: 'ऊ', word: 'ऊन', meaning: 'Oon · Wool Ball', spokenPhrase: 'ऊ से ऊन', artKind: 'wool', colors: pal(5) },
  { id: 'hi-ऋ', script: 'hindi', group: 'swar', letter: 'ऋ', word: 'ऋषि', meaning: 'Rishi · Sage', spokenPhrase: 'ऋ से ऋषि', artKind: 'sage', colors: pal(7) },
  { id: 'hi-ए', script: 'hindi', group: 'swar', letter: 'ए', word: 'एड़ी', meaning: 'Edi · Heel / Shoe', spokenPhrase: 'ए से एड़ी', artKind: 'shoe', colors: pal(1) },
  { id: 'hi-ऐ', script: 'hindi', group: 'swar', letter: 'ऐ', word: 'ऐनक', meaning: 'Ainak · Spectacles', spokenPhrase: 'ऐ से ऐनक', artKind: 'glasses', colors: pal(6) },
  { id: 'hi-ओ', script: 'hindi', group: 'swar', letter: 'ओ', word: 'ओखली', meaning: 'Okhli · Mortar', spokenPhrase: 'ओ से ओखली', artKind: 'mortar', colors: pal(7) },
  { id: 'hi-औ', script: 'hindi', group: 'swar', letter: 'औ', word: 'औरत', meaning: 'Aurat / Flower', spokenPhrase: 'औ से औरत', artKind: 'flower', colors: pal(5) },
  { id: 'hi-अं', script: 'hindi', group: 'swar', letter: 'अं', word: 'अंगूर', meaning: 'Angoor · Grapes', spokenPhrase: 'अं से अंगूर', artKind: 'grapes', colors: pal(2) },
  { id: 'hi-अः', script: 'hindi', group: 'swar', letter: 'अः', word: 'प्रातः', meaning: 'Pratah · Sunrise', spokenPhrase: 'अः खाली, प्रातः', artKind: 'morning', colors: pal(3) },

  // व्यंजन (Vyanjan)
  { id: 'hi-क', script: 'hindi', group: 'vyanjan', letter: 'क', word: 'कबूतर', meaning: 'Kabootar · Pigeon', spokenPhrase: 'क से कबूतर', artKind: 'pigeon', colors: pal(6) },
  { id: 'hi-ख', script: 'hindi', group: 'vyanjan', letter: 'ख', word: 'खरगोश', meaning: 'Khargosh · Rabbit', spokenPhrase: 'ख से खरगोश', artKind: 'rabbit', colors: pal(5) },
  { id: 'hi-ग', script: 'hindi', group: 'vyanjan', letter: 'ग', word: 'गमला', meaning: 'Gamla · Flowerpot', spokenPhrase: 'ग से गमला', artKind: 'flowerpot', colors: pal(2) },
  { id: 'hi-घ', script: 'hindi', group: 'vyanjan', letter: 'घ', word: 'घड़ी', meaning: 'Ghadi · Clock', spokenPhrase: 'घ से घड़ी', artKind: 'watch', colors: pal(1) },
  { id: 'hi-ङ', script: 'hindi', group: 'vyanjan', letter: 'ङ', word: 'ङ खाली', meaning: 'Nga · Anunasik', spokenPhrase: 'ङ खाली', artKind: 'blank_gem', colors: pal(4) },

  { id: 'hi-च', script: 'hindi', group: 'vyanjan', letter: 'च', word: 'चम्मच', meaning: 'Chammach · Spoon', spokenPhrase: 'च से चम्मच', artKind: 'spoon', colors: pal(6) },
  { id: 'hi-छ', script: 'hindi', group: 'vyanjan', letter: 'छ', word: 'छतरी', meaning: 'Chhatri · Umbrella', spokenPhrase: 'छ से छतरी', artKind: 'umbrella', colors: pal(4) },
  { id: 'hi-ज', script: 'hindi', group: 'vyanjan', letter: 'ज', word: 'जहाज', meaning: 'Jahaaj · Ship', spokenPhrase: 'ज से जहाज', artKind: 'ship', colors: pal(1) },
  { id: 'hi-झ', script: 'hindi', group: 'vyanjan', letter: 'झ', word: 'झंडा', meaning: 'Jhanda · Flag', spokenPhrase: 'झ से झंडा', artKind: 'flag', colors: pal(7) },
  { id: 'hi-ञ', script: 'hindi', group: 'vyanjan', letter: 'ञ', word: 'ञ खाली', meaning: 'Nya · Anunasik', spokenPhrase: 'ञ खाली', artKind: 'blank_gem', colors: pal(4) },

  { id: 'hi-ट', script: 'hindi', group: 'vyanjan', letter: 'ट', word: 'टमाटर', meaning: 'Tamatar · Tomato', spokenPhrase: 'ट से टमाटर', artKind: 'tomato', colors: pal(0) },
  { id: 'hi-ठ', script: 'hindi', group: 'vyanjan', letter: 'ठ', word: 'ठेला', meaning: 'Thela · Cart', spokenPhrase: 'ठ से ठेला', artKind: 'cart', colors: pal(3) },
  { id: 'hi-ड', script: 'hindi', group: 'vyanjan', letter: 'ड', word: 'डमरू', meaning: 'Damaru · Hand Drum', spokenPhrase: 'ड से डमरू', artKind: 'damaru', colors: pal(7) },
  { id: 'hi-ढ', script: 'hindi', group: 'vyanjan', letter: 'ढ', word: 'ढोलक', meaning: 'Dholak · Drum', spokenPhrase: 'ढ से ढोलक', artKind: 'drum', colors: pal(3) },
  { id: 'hi-ण', script: 'hindi', group: 'vyanjan', letter: 'ण', word: 'बाण', meaning: 'Baan · Arrow', spokenPhrase: 'ण से बाण', artKind: 'arrow', colors: pal(6) },

  { id: 'hi-त', script: 'hindi', group: 'vyanjan', letter: 'त', word: 'तरबूज', meaning: 'Tarbooj · Watermelon', spokenPhrase: 'त से तरबूज', artKind: 'watermelon', colors: pal(2) },
  { id: 'hi-थ', script: 'hindi', group: 'vyanjan', letter: 'थ', word: 'थर्मस', meaning: 'Thermas · Flask', spokenPhrase: 'थ से थर्मस', artKind: 'thermos', colors: pal(1) },
  { id: 'hi-द', script: 'hindi', group: 'vyanjan', letter: 'द', word: 'दवात', meaning: 'Dawat · Inkpot', spokenPhrase: 'द से दवात', artKind: 'inkpot', colors: pal(4) },
  { id: 'hi-ध', script: 'hindi', group: 'vyanjan', letter: 'ध', word: 'धनुष', meaning: 'Dhanush · Bow', spokenPhrase: 'ध से धनुष', artKind: 'bow', colors: pal(3) },
  { id: 'hi-न', script: 'hindi', group: 'vyanjan', letter: 'न', word: 'नल', meaning: 'Nal · Water Tap', spokenPhrase: 'न से नल', artKind: 'tap', colors: pal(6) },

  { id: 'hi-प', script: 'hindi', group: 'vyanjan', letter: 'प', word: 'पतंग', meaning: 'Patang · Kite', spokenPhrase: 'प से पतंग', artKind: 'kite', colors: pal(5) },
  { id: 'hi-फ', script: 'hindi', group: 'vyanjan', letter: 'फ', word: 'फल', meaning: 'Phal · Fruits', spokenPhrase: 'फ से फल', artKind: 'fruitbowl', colors: pal(0) },
  { id: 'hi-ब', script: 'hindi', group: 'vyanjan', letter: 'ब', word: 'बत्तख', meaning: 'Battakh · Duck', spokenPhrase: 'ब से बत्तख', artKind: 'duck', colors: pal(3) },
  { id: 'hi-भ', script: 'hindi', group: 'vyanjan', letter: 'भ', word: 'भालू', meaning: 'Bhalu · Bear', spokenPhrase: 'भ से भालू', artKind: 'bear', colors: pal(7) },
  { id: 'hi-म', script: 'hindi', group: 'vyanjan', letter: 'म', word: 'मछली', meaning: 'Machhli · Fish', spokenPhrase: 'म से मछली', artKind: 'fish', colors: pal(1) },

  { id: 'hi-य', script: 'hindi', group: 'vyanjan', letter: 'य', word: 'यज्ञ', meaning: 'Yajna · Sacred Fire', spokenPhrase: 'य से यज्ञ', artKind: 'yajna', colors: pal(7) },
  { id: 'hi-र', script: 'hindi', group: 'vyanjan', letter: 'र', word: 'रथ', meaning: 'Rath · Chariot', spokenPhrase: 'र से रथ', artKind: 'chariot', colors: pal(3) },
  { id: 'hi-ल', script: 'hindi', group: 'vyanjan', letter: 'ल', word: 'लट्टू', meaning: 'Lattu · Spinning Top', spokenPhrase: 'ल से लट्टू', artKind: 'top', colors: pal(5) },
  { id: 'hi-व', script: 'hindi', group: 'vyanjan', letter: 'व', word: 'वन', meaning: 'Van · Forest', spokenPhrase: 'व से वन', artKind: 'forest', colors: pal(2) },
  { id: 'hi-श', script: 'hindi', group: 'vyanjan', letter: 'श', word: 'शलगम', meaning: 'Shalgam · Turnip', spokenPhrase: 'श से शलगम', artKind: 'turnip', colors: pal(4) },
  { id: 'hi-ष', script: 'hindi', group: 'vyanjan', letter: 'ष', word: 'षट्कोण', meaning: 'Shatkon · Hexagon', spokenPhrase: 'ष से षट्कोण', artKind: 'hexagon', colors: pal(6) },
  { id: 'hi-स', script: 'hindi', group: 'vyanjan', letter: 'स', word: 'सेब', meaning: 'Seb · Apple', spokenPhrase: 'स से सेब', artKind: 'apple', colors: pal(0) },
  { id: 'hi-ह', script: 'hindi', group: 'vyanjan', letter: 'ह', word: 'हाथी', meaning: 'Hathi · Elephant', spokenPhrase: 'ह से हाथी', artKind: 'elephant', colors: pal(1) },
  { id: 'hi-क्ष', script: 'hindi', group: 'vyanjan', letter: 'क्ष', word: 'क्षत्रिय', meaning: 'Kshatriya · Shield', spokenPhrase: 'क्ष से क्षत्रिय', artKind: 'shield', colors: pal(7) },
  { id: 'hi-त्र', script: 'hindi', group: 'vyanjan', letter: 'त्र', word: 'त्रिशूल', meaning: 'Trishul · Trident', spokenPhrase: 'त्र से त्रिशूल', artKind: 'trident', colors: pal(3) },
  { id: 'hi-ज्ञ', script: 'hindi', group: 'vyanjan', letter: 'ज्ञ', word: 'ज्ञानी', meaning: 'Gyani · Wisdom Book', spokenPhrase: 'ज्ञ से ज्ञानी', artKind: 'scholar', colors: pal(4) },
];

export const ALL_ALPHABET_ITEMS: AlphabetItem[] = [
  ...ENGLISH_ALPHABET_ITEMS,
  ...HINDI_ALPHABET_ITEMS,
];

export function getAlphabetById(id?: string): AlphabetItem {
  return ALL_ALPHABET_ITEMS.find((item) => item.id === id) || ENGLISH_ALPHABET_ITEMS[0];
}
