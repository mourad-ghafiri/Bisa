export declare function titleWords(active: string | null | undefined, pets: readonly { id: string; displayName: string }[]): string;
export declare function returningPet<P extends { id: string; displayName: string; origin?: string }>(active: string | null | undefined, pets: readonly P[], last: string | null | undefined): P | null;
export declare function switchWords(active: string | null | undefined, comes?: string | null): { label: string; hint: string };
export declare function sizeWords(size: number): string;
export declare function positionWords(moved: boolean): string;
