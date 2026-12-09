using Ball.Domain.Users;

namespace Ball.Application.Auth;

/// <summary>Issues the app's own access token for a user. Implemented in Ball.Api.</summary>
public interface IAccessTokenIssuer
{
    AccessToken Issue(User user);
}
