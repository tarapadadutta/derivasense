
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
    try {
        // LOCALHOST: Read directly from the local JSON file.
        // No Neon connection is required.
        if (!process.env.VERCEL) {
            const filePath = path.join(
                process.cwd(),
                "public",
                "fiidii_data.json"
            );

            const fileContent = await readFile(filePath, "utf8");
            const fiidiiData = JSON.parse(fileContent);

            return NextResponse.json(fiidiiData, {
                status: 200,
                headers: {
                    "Cache-Control":
                        "no-store, no-cache, must-revalidate, proxy-revalidate",
                    "Pragma": "no-cache",
                    "Expires": "0",
                },
            });
        }

        // VERCEL: Preserve the existing Neon database connection.
        const databaseUrl = process.env.DATABASE_URL;

        if (!databaseUrl) {
            return NextResponse.json(
                { error: "DATABASE_URL is not configured" },
                { status: 500 }
            );
        }

        const sql = neon(databaseUrl);

        const rows = await sql`
            SELECT
                id,
                as_of,
                data,
                updated_at
            FROM public.fiidii_data
            WHERE id = 1
            LIMIT 1
        `;

        if (rows.length === 0) {
            return NextResponse.json(
                { error: "FII/DII data not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(rows[0].data, {
            status: 200,
            headers: {
                "Cache-Control":
                    "no-store, no-cache, must-revalidate, proxy-revalidate",
                "Pragma": "no-cache",
                "Expires": "0",
            },
        });

    } catch (error) {
        console.error("FII/DII API error:", error);

        return NextResponse.json(
            { error: "Failed to load FII/DII data" },
            { status: 500 }
        );
    }
}
