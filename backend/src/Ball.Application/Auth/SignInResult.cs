using Ball.Application.Users;

namespace Ball.Application.Auth;

public sealed record SignInResult(AccessToken AccessToken, UserProfile User);
