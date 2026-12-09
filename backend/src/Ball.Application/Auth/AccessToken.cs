namespace Ball.Application.Auth;

/// <summary>The app's own bearer token, sent with requests that need a signed-in player.</summary>
public sealed record AccessToken(string Token, DateTimeOffset ExpiresAt);
