export default async (req, context) => {
    // Handle CORS preflight
    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    // Only allow POST requests
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method Not Allowed" }), { 
        status: 405,
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
  
    try {
      // Parse request body
      let requestData;
      try {
        requestData = await req.json();
      } catch (parseError) {
        return new Response(JSON.stringify({ error: "Invalid request body: " + parseError.message }), {
          status: 400,
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      const { prompt, image } = requestData;
      
      if (!prompt || !image) {
        return new Response(JSON.stringify({ error: "Missing required fields: prompt and image" }), {
          status: 400,
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
      
      // Get the key from Netlify Environment Variables
      const apiKey = Netlify.env.get("GEMINI_API_KEY");
  
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "Server API Key not configured" }), {
          status: 500,
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
  
      // Call Google Gemini API from the server side
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: prompt },
                { inline_data: { mime_type: "image/jpeg", data: image } }
              ]
            }]
          }),
        }
      );
  
      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.text();
        } catch (e) {
          errorData = "Unknown error from Gemini API";
        }
        return new Response(JSON.stringify({ 
          error: "Gemini API error: " + (errorData || `Status ${response.status}`)
        }), {
          status: response.status,
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        return new Response(JSON.stringify({ 
          error: "Failed to parse Gemini API response: " + jsonError.message 
        }), {
          status: 500,
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      return new Response(JSON.stringify(data), {
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
  
    } catch (error) {
      console.error("Function error:", error);
      return new Response(JSON.stringify({ 
        error: "Server error: " + error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined
      }), {
        status: 500,
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }
  };