using Ball.Application.Users;

namespace Ball.Api.Controllers.Api.Models;

/// <summary>Send <see cref="AccessToken"/> as <c>Authorization: Bearer …</c> until <see cref="ExpiresAt"/>.</summary>
public sealed record SignInResponse(string AccessToken, DateTimeOffset ExpiresAt, UserProfile User);
