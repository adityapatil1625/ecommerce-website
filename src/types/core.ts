import { Timestamp } from "firebase/firestore";

export interface BaseType {
  id: string;
  active: boolean;
  deletedAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}