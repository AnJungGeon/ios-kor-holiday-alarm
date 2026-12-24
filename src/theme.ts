import { useColorScheme } from 'react-native';

const light = {
  bg: '#E9ECF3', card: '#FFFFFF', soft: '#EEF1F8', text: '#141A33', sub: '#5A6280', line: '#D9DEEA',
  tint: '#22327A', fill: '#22327A', onFill: '#FFFFFF', red: '#C4122F',
};
const dark: typeof light = {
  bg: '#0A0D18', card: '#161B2C', soft: '#222942', text: '#EEF1FA', sub: '#A3ACC8', line: '#2B334D',
  tint: '#AFC0FF', fill: '#4A60CC', onFill: '#FFFFFF', red: '#FF8088',
};
export const useColors = () => (useColorScheme() === 'dark' ? dark : light);
