import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

const globalForMongo = globalThis as typeof globalThis & {
    _betterAuthMongoClient?: MongoClient;
    _betterAuthMongoClientPromise?: Promise<MongoClient>;
};

const uri = process.env.MONGODB_URL as string;

const clientPromise =
    globalForMongo._betterAuthMongoClientPromise ??
    (() => {
        const client = new MongoClient(uri);
        globalForMongo._betterAuthMongoClient = client;
        globalForMongo._betterAuthMongoClientPromise = client.connect();
        return globalForMongo._betterAuthMongoClientPromise;
    })();

const client = await clientPromise;
const db = client.db("pizzahub");

export const getDb = async () => {
    const connectedClient = await clientPromise;
    return connectedClient.db("pizzahub");
};

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(db, {
        client,
    }),
    emailAndPassword: {
        enabled: true,
    },
    user: {
        additionalFields: {
            role: {
                type: ["customer", "vendor", "admin"],
                input: true,
            },
            isBlocked: {
                type: "boolean",
                defaultValue: false,
            },
        },
    },
    plugins: [
        jwt({
            jwt: {
                issuer: process.env.BETTER_AUTH_URL,
                audience: process.env.BETTER_AUTH_URL,
                definePayload: ({ user }) => ({
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role ?? "customer",
                    isBlocked: Boolean(user.isBlocked),
                }),
            },
        }),
    ],
});