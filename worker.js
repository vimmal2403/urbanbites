export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Test database connection
    if (url.pathname === "/api/health") {
      try {
        await env.DB.prepare("SELECT 1").first();

        return Response.json({
          success: true,
          message: "Urban Bites database connected!"
        });
      } catch (error) {
        return Response.json({
          success: false,
          message: "Database connection failed"
        }, { status: 500 });
      }
    }

    // Keep serving the existing customer website
    return env.ASSETS.fetch(request);
  }
};
