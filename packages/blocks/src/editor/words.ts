import type { BlockType, Category } from "../spec.js";

/** The words on the blocks: `blocks` in the translation files. */
export interface BlockWords {
  categories: Record<Category, string>;
  /** `%1`, `%2`: the block's places. */
  words: Record<BlockType | "show_value_port" | "together_and" | "if_else_else", string>;
  choices: Record<string, string>;
  yes: string;
  no: string;
  hello: string;
  myNotes: string;
  noNotes: string;
  listen: string;
  again: string;
  notes: string;
  makeVariable: string;
  bumpHelp: string;
  /** A phone button's two stacks. */
  whenPressed: string;
  whenLetGo: string;
}
