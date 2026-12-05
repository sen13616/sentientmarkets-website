from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # pydantic-settings reads backend/.env itself (path is relative to the
    # working directory uvicorn is started from). Nothing in the app reads
    # os.environ directly, so no separate load_dotenv() call is needed.
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    ALPHA_VANTAGE_API_KEY: str = ""
    FINNHUB_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    # External SentimentAPI (docs/SENTIMENTAPI_CONTRACT.md). PRO_API_KEY is the
    # pro Bearer key; services/sentiment_api.py refuses to call upstream and
    # logs an explicit config error when it is empty (never a silent 401 loop).
    SENTIMENT_API_BASE_URL: str = "https://sentimentapi-p.up.railway.app"
    PRO_API_KEY: str = ""
    REDIS_URL: str = "redis://localhost:6379"
    # Contact form (api/routes/contact.py). RESEND_API_KEY is server-side
    # only — it must never reach the client. The route refuses to send and
    # returns 502 when RESEND_API_KEY or CONTACT_INBOX_EMAIL is empty.
    RESEND_API_KEY: str = ""
    RESEND_FROM: str = "onboarding@resend.dev"  # verified sender post-domain-cutover
    CONTACT_INBOX_EMAIL: str = ""
    ENVIRONMENT: str = "development"
    # Comma-separated list of allowed CORS origins, e.g.:
    # "https://themarketmood.ai,https://www.themarketmood.ai"
    # Leave empty to use the default deployed origin list below.
    CORS_ORIGINS: str = ""

    def get_cors_origins(self) -> list[str]:
        """Static allowed origins (env override or the deployed defaults).

        Covers production domains and localhost only. Vercel preview URLs
        (variable deploy hash AND variable team slug) are handled separately
        by the allow_origin_regex on the CORSMiddleware in main.py.
        """
        if self.CORS_ORIGINS:
            return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        # Default: the deployed origin set (kept identical to the list
        # previously hardcoded in main.py).
        return [
            "http://localhost:3000",
            "http://localhost:3001",
            "https://sentientmarkets-ai.vercel.app",
            "https://sentientmarkets2.vercel.app",
            "https://sentientmarkets.vercel.app",
            "https://sentientmarkets-git-main-sen13616.vercel.app",
            "https://themarketmood.ai",
            "https://www.themarketmood.ai",
        ]


settings = Settings()
