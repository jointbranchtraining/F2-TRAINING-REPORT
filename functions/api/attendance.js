export async function onRequestPost(context) {
  try {
    const { request, env } = context;

    if (!env.GAS_WEB_APP_URL || !env.F2_API_KEY) {
      throw new Error("Backend configuration missing.");
    }

    const body = await request.json();

    const allowedActions = [
      "getDates",
      "getAttendance",
      "saveAttendance"
    ];

    if (!allowedActions.includes(body.action)) {
      return Response.json({
        success: false,
        message: "Invalid action."
      }, {
        status: 400
      });
    }

    const response = await fetch(env.GAS_WEB_APP_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      redirect: "follow",

      body: JSON.stringify({
        apiKey: env.F2_API_KEY,
        action: body.action,
        trainingDate: body.trainingDate,
        payload: body.payload
      })
    });

    const result = await response.json();

    return Response.json(result);

  } catch (error) {
    return Response.json({
      success: false,
      message: "Unable to process attendance."
    }, {
      status: 500
    });
  }
}