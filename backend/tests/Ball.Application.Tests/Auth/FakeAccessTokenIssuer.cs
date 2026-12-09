using Ball.Application.Auth;
using Ball.Domain.Users;

namespace Ball.Application.Tests.Auth;

/// <summary>Issues a readable token naming the user, valid for an hour.</summary>
internal sealed class FakeAccessTokenIssuer(DateTimeOffset now) : IAccessTokenIssuer
{
    public AccessToken Issue(User user) => new($"token-for-{user.Id}", now.AddHours(1));
}
