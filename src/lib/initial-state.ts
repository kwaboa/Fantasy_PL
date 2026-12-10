import type { PointEntry } from "@/lib/points";

export type DrinkPurchase = { id: string; monthKey: string; boughtBy: 0 | 1; forPerson: 0 | 1; item: string; quantity: number; date: string; note: string };
export type SavedState = { entries: PointEntry[]; names: [string, string]; purchases: DrinkPurchase[] };
export const INITIAL_STATE: SavedState = {
  "entries": [
    {
      "id": "05657104-ca9a-464a-be96-0be85eee2af1",
      "person": 1,
      "points": 68,
      "date": "2026-08-24",
      "note": "Gameweek 1"
    },
    {
      "id": "4e5ea9b8-5f0a-4898-b300-0ad6d319e21d",
      "person": 0,
      "points": 60,
      "date": "2026-08-24",
      "note": "Gameweek 1"
    },
    {
      "id": "5fc1f9d9-4516-4fb0-bb37-e23197dbf444",
      "person": 0,
      "points": 81,
      "date": "2026-08-31",
      "note": "Gameweek 2"
    },
    {
      "id": "e1c27959-34a0-467a-86f7-cf5e05f28587",
      "person": 1,
      "points": 96,
      "date": "2026-08-31",
      "note": "Gameweek 2"
    },
    {
      "id": "dacd3489-e904-485b-8695-07cbe08947b9",
      "person": 1,
      "points": 52,
      "date": "2026-09-06",
      "note": "Gameweek 3"
    },
    {
      "id": "d3fe2085-e7d2-4403-a835-26b1be456db4",
      "person": 0,
      "points": 62,
      "date": "2026-09-06",
      "note": "Gameweek 3"
    },
    {
      "id": "1ae6578d-2a8e-43aa-ac50-b87ee9fe6a7e",
      "person": 0,
      "points": 87,
      "date": "2026-09-14",
      "note": "Gameweek 4"
    },
    {
      "id": "da7e53f1-a388-48ad-8f1a-0216b4dd42e9",
      "person": 1,
      "points": 69,
      "date": "2026-09-14",
      "note": "Gameweek 4"
    },
    {
      "id": "ab87fa90-3455-44e6-bc7c-4b469de00635",
      "person": 1,
      "points": 31,
      "date": "2026-09-20",
      "note": "Gameweek 5"
    },
    {
      "id": "daed236c-179a-471e-ac93-d8bac0e70b91",
      "person": 0,
      "points": 63,
      "date": "2026-09-20",
      "note": "Gameweek 5"
    },
    {
      "id": "cee88387-b2f0-4652-975d-7ca2cf558f4b",
      "person": 1,
      "points": 57,
      "date": "2026-10-12",
      "note": "Gameweek 6"
    },
    {
      "id": "fbfd884f-5351-447b-a1c1-806add6c991f",
      "person": 0,
      "points": 61,
      "date": "2026-10-12",
      "note": "Gameweek 6"
    },
    {
      "id": "e7dc46c5-9d30-45b0-ad9f-0174a4d7ced8",
      "person": 0,
      "points": 73,
      "date": "2026-10-19",
      "note": "Gameweek 7"
    },
    {
      "id": "d6bef9cb-103f-4491-a6ac-e45a6f73dff7",
      "person": 1,
      "points": 64,
      "date": "2026-10-19",
      "note": "Gameweek 7"
    },
    {
      "id": "ece83b82-1dc7-4520-802c-a30409c2089b",
      "person": 1,
      "points": 49,
      "date": "2026-10-25",
      "note": "Gameweek 8"
    },
    {
      "id": "d790a994-9592-44a3-9bd4-0e61b7792c50",
      "person": 0,
      "points": 48,
      "date": "2026-10-25",
      "note": "Gameweek 8"
    },
    {
      "id": "1e866c17-b910-4ee9-9f81-46fa2a5216bd",
      "person": 1,
      "points": 57,
      "date": "2026-10-31",
      "note": "Gameweek 9"
    },
    {
      "id": "c62cfac3-12da-4dce-b874-1d82158a036c",
      "person": 0,
      "points": 74,
      "date": "2026-10-31",
      "note": "Gameweek 9"
    },
    {
      "id": "70c559bd-8946-4e47-a8be-e7fa03d18e7e",
      "person": 0,
      "points": 39,
      "date": "2026-11-08",
      "note": "Gameweek 10"
    },
    {
      "id": "2b51b2ab-e83a-470b-997f-f596e7cfa02b",
      "person": 1,
      "points": 63,
      "date": "2026-11-08",
      "note": "Gameweek 10"
    },
    {
      "id": "4f4a5264-5e15-4106-a6fc-84a7ff2ad692",
      "person": 1,
      "points": 28,
      "date": "2026-11-23",
      "note": "Gameweek 11"
    },
    {
      "id": "1382d60d-f461-4632-9951-2c80406e99c2",
      "person": 0,
      "points": 35,
      "date": "2026-11-23",
      "note": "Gameweek 11"
    },
    {
      "id": "98d98c00-ffcf-4c07-8d51-347a0eee55e6",
      "person": 0,
      "points": 32,
      "date": "2026-11-29",
      "note": "Gameweek 12"
    },
    {
      "id": "82477091-7676-4ae0-ad0c-bafd03513eb1",
      "person": 1,
      "points": 52,
      "date": "2026-11-29",
      "note": "Gameweek 12"
    },
    {
      "id": "d4802539-33cf-4234-a45f-d01e32c89de4",
      "person": 1,
      "points": 43,
      "date": "2026-12-03",
      "note": "Gameweek 13"
    },
    {
      "id": "30011b5c-8194-4b4d-8804-56357a3548f7",
      "person": 0,
      "points": 45,
      "date": "2026-12-03",
      "note": "Gameweek 13"
    },
    {
      "id": "90082097-7e8f-40a8-9816-6f132ceeee76",
      "person": 0,
      "points": 68,
      "date": "2026-12-06",
      "note": "Gameweek 14"
    },
    {
      "id": "6379dc45-666f-462d-9f68-4ae5a1631bc9",
      "person": 1,
      "points": 34,
      "date": "2026-12-06",
      "note": "Gameweek 14"
    }
  ],
  "names": [
    "Ricekrem",
    "Trust_the_Process?"
  ],
  "purchases": []
};
