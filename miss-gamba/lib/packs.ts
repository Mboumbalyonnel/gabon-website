export type VotePack = {
  id: string;
  votes: number;
  price: number;
  label: string;
  isDiscovery?: boolean;
};

export const VOTE_PACKS: VotePack[] = [
  { id: 'pack_1',  votes: 1,  price: 200,  label: '1 Vote',   isDiscovery: true },
  { id: 'pack_5',  votes: 5,  price: 500,  label: '5 Votes' },
  { id: 'pack_10', votes: 10, price: 1000, label: '10 Votes' },
  { id: 'pack_25', votes: 25, price: 2000, label: '25 Votes' },
  { id: 'pack_50', votes: 50, price: 3500, label: '50 Votes' },
];
