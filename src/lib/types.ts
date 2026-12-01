export type Status = "creation" | "counted" | "duplicate" | "late" | "unreadable";

/** One bank transfer to the petition address, as read from the chain. */
export interface RawTransfer {
  hash: string; // Cosmos tx hash, upper-case hex
  height: number;
  time: string; // ISO block time
  sender: string;
  recipient: string;
  amount: string; // integer string, in denom
  denom: string;
  memo: string;
}

export interface Petition {
  title: string;
  textHash: string; // sha256 hex of the normalised letter text
  goal: number;
  closes: number; // unix seconds
  nonce: string;
  organiser: string;
  address: string;
  id: string; // creation tx hash
  height: number;
  time: string;
}

export interface Row extends RawTransfer {
  status: Status;
  name?: string;
  reason: string;
}

export interface Tally {
  petition: Petition | null;
  rows: Row[]; // chronological, includes the creation row
  counted: number;
}
