using Ball.Application.Auth;

namespace Ball.Application.Tests.Auth;

/// <summary>Accepts only the tokens it was told about.</summary>
internal sealed class FakeGoogleTokenValidator : IGoogleTokenValidator
{
    private readonly Dictionary<string, GoogleIdentity> _tokens = [];

    public FakeGoogleTokenValidator Accept(string idToken, GoogleIdentity identity)
    {
        _tokens[idToken] = identity;
        return this;
    }

    public Task<GoogleIdentity?> ValidateAsync(string idToken, CancellationToken cancellationToken) =>
        Task.FromResult(_tokens.GetValueOrDefault(idToken));
}
