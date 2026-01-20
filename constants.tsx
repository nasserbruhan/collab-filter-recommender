
import { Interaction, ItemMetadata } from './types';

export const INITIAL_INTERACTIONS: Interaction[] = [
  { userId: "U1", itemId: "M1", rating: 5 },
  { userId: "U1", itemId: "M2", rating: 4 },
  { userId: "U1", itemId: "M5", rating: 2 },
  { userId: "U2", itemId: "M1", rating: 4 },
  { userId: "U2", itemId: "M3", rating: 5 },
  { userId: "U3", itemId: "M2", rating: 5 },
  { userId: "U3", itemId: "M4", rating: 4 },
  { userId: "U4", itemId: "M1", rating: 2 },
  { userId: "U4", itemId: "M5", rating: 5 },
  { userId: "U5", itemId: "M3", rating: 4 },
  { userId: "U5", itemId: "M4", rating: 5 },
];

export const INITIAL_METADATA: ItemMetadata[] = [
  { itemId: "M1", title: "Interstellar", category: "Sci-Fi", tags: ["Space", "Nolan", "Time"], imageUrl: "https://picsum.photos/seed/interstellar/400/600" },
  { itemId: "M2", title: "Inception", category: "Sci-Fi", tags: ["Dreams", "Heist", "Nolan"], imageUrl: "https://picsum.photos/seed/inception/400/600" },
  { itemId: "M3", title: "The Godfather", category: "Crime", tags: ["Mafia", "Classic", "Drama"], imageUrl: "https://picsum.photos/seed/godfather/400/600" },
  { itemId: "M4", title: "Pulp Fiction", category: "Crime", tags: ["Quentin", "Dialogue", "Non-linear"], imageUrl: "https://picsum.photos/seed/pulp/400/600" },
  { itemId: "M5", title: "Toy Story", category: "Animation", tags: ["Kids", "Friendship", "Pixar"], imageUrl: "https://picsum.photos/seed/toystory/400/600" },
  { itemId: "M6", title: "The Dark Knight", category: "Action", tags: ["Batman", "Joker", "Nolan"], imageUrl: "https://picsum.photos/seed/darkknight/400/600" },
  { itemId: "M7", title: "Spirited Away", category: "Animation", tags: ["Ghibli", "Fantasy", "Anime"], imageUrl: "https://picsum.photos/seed/spirited/400/600" },
  { itemId: "M8", title: "Arrival", category: "Sci-Fi", tags: ["Language", "Aliens", "Mind-bending"], imageUrl: "https://picsum.photos/seed/arrival/400/600" },
];
