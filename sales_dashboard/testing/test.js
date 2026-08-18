const URL =
"https://uhogvkkgksfcujqrptdj.supabase.co/rest/v1/orders";

const API_KEY =
"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVob2d2a2tna3NmY3VqcXJwdGRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUwNDI2ODAsImV4cCI6MjEwMDYxODY4MH0.csTfMdx3O4Dy2PUhPj8Cy1kPuvUYac0wUN82_Qn0z_0";

fetch(URL, {
  method: "GET",
  headers: {
    apikey: API_KEY,
    Authorization: `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
  },
})
  .then((res) => res.json())
  .then((data) => {
    console.log(data);

    document.getElementById("output").textContent =
      JSON.stringify(data, null, 2);
  })
  .catch(console.error);