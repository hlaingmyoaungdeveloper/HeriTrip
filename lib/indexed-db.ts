export type DemoRole = "TOURIST" | "SELLER" | "ADMIN";

export type DemoUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: DemoRole;
  phone: string | null;
  address: string | null;
  marketingOptIn: boolean;
};

const DB_NAME = "heritrip-demo";
const DB_VERSION = 1;
const SESSION_KEY = "heritrip-demo-session";

const demoUsers: DemoUser[] = [
  { id: "demo-admin", name: "HeriTrip Editor", email: "admin@haritrip.test", password: "Admin@123", role: "ADMIN", phone: null, address: null, marketingOptIn: false },
  { id: "demo-seller", name: "Daw Hnin", email: "seller@haritrip.test", password: "Seller@123", role: "SELLER", phone: null, address: null, marketingOptIn: false },
  { id: "demo-weaver", name: "Ko Min", email: "weaver@haritrip.test", password: "Seller@123", role: "SELLER", phone: null, address: null, marketingOptIn: false },
];

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

export function openDemoDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("users")) {
        const users = db.createObjectStore("users", { keyPath: "id" });
        users.createIndex("email", "email", { unique: true });
      }
      for (const store of ["products", "orders", "destinations", "shops"]) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open IndexedDB."));
  });
}

export async function seedDemoData() {
  const db = await openDemoDb();
  const tx = db.transaction("users", "readwrite");
  const store = tx.objectStore("users");
  for (const user of demoUsers) {
    if (!(await requestResult(store.get(user.id)))) store.put(user);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  db.close();
}

export async function loginDemo(email: string, password: string) {
  await seedDemoData();
  const db = await openDemoDb();
  const tx = db.transaction("users", "readonly");
  const user = await requestResult<DemoUser | undefined>(
    tx.objectStore("users").index("email").get(email.trim().toLowerCase()),
  );
  db.close();
  if (!user || user.password !== password) return null;
  localStorage.setItem(SESSION_KEY, user.id);
  return user;
}

export async function registerDemo(input: Pick<DemoUser, "name" | "email" | "password"> & { role: DemoRole }) {
  await seedDemoData();
  const db = await openDemoDb();
  const tx = db.transaction("users", "readwrite");
  const store = tx.objectStore("users");
  const email = input.email.trim().toLowerCase();
  const existing = await requestResult<DemoUser | undefined>(store.index("email").get(email));
  if (existing) {
    db.close();
    throw new Error("An account with this email already exists.");
  }
  const user: DemoUser = { id: crypto.randomUUID(), name: input.name.trim(), email, password: input.password, role: input.role, phone: null, address: null, marketingOptIn: false };
  store.add(user);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return user;
}

export async function getDemoSession() {
  await seedDemoData();
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const db = await openDemoDb();
  const user = await requestResult<DemoUser | undefined>(db.transaction("users").objectStore("users").get(id));
  db.close();
  return user ?? null;
}

export function logoutDemo() {
  localStorage.removeItem(SESSION_KEY);
}
