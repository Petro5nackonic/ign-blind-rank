export type Game = {
  id: string;
  title: string;
  year?: number;
  image: string;
};

export const UBISOFT_POOL: Game[] = [
  { id: "ac2", title: "Assassin’s Creed II", year: 2009, image: "/covers/ac2.webp" },
  { id: "ac4", title: "Assassin’s Creed IV: Black Flag", year: 2013, image: "/covers/ac4.webp" },
  { id: "fc3", title: "Far Cry 3", year: 2012, image: "/covers/fc3.webp" },
  { id: "scct", title: "Splinter Cell: Chaos Theory", year: 2005, image: "/covers/scct.webp" },
  { id: "rayman", title: "Rayman Legends", year: 2013, image: "/covers/rayman.webp" },
  { id: "wd2", title: "Watch Dogs 2", year: 2016, image: "/covers/wd2.webp" },
  { id: "division", title: "The Division", year: 2016, image: "/covers/division.webp" },
  { id: "r6s", title: "Rainbow Six Siege", year: 2015, image: "/covers/r6s.webp" },
  { id: "prince", title: "Prince of Persia: The Sands of Time", year: 2003, image: "/covers/prince.webp" },
  { id: "immortals", title: "Immortals Fenyx Rising", year: 2020, image: "/covers/immortals.webp" },
];
