
export default async (request) => {
    if (request.method !== "POST") {
        return new Response(
            JSON.stringify({ error: "Method not allowed" }),
            { status: 405 }
        );
    }

    return new Response(
        JSON.stringify({
            message: "Backend XDstore aktif",
            note: "Menunggu integrasi verifikasi pembayaran"
        }),
        {
            status: 200,
            headers: {
                "Content-Type": "application/json"
            }
        }
    );
};
