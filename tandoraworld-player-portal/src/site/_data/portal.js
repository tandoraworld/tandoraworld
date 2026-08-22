require("dotenv").config();

module.exports = () => {
  const publicConfig = {
    supabaseUrl: process.env.SUPABASE_URL || "",
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
  };

  return {
    configured: Boolean(publicConfig.supabaseUrl && publicConfig.supabaseAnonKey),
    clientConfigJson: JSON.stringify(publicConfig).replace(/</g, "\\u003c"),
  };
};
