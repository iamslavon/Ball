using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Ball.Application.Auth;

namespace Ball.Api.Tests.Auth;

public class AuthEndpointsTests : IDisposable
{
    private readonly BallApiFactory _factory = new();
    private readonly HttpClient _client;

    public AuthEndpointsTests()
    {
        _factory.Google.Accept("ann-google-token", new GoogleIdentity("google-ann", "Ann Smith", "ann@example.com"));
        _client = _factory.CreateClient();
    }

    public void Dispose() => _factory.Dispose();

    private Task<HttpResponseMessage> SignInAsync(string idToken) =>
        _client.PostAsJsonAsync("/api/auth/google", new { idToken });

    private static async Task<JsonElement> JsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;

    private async Task<string> AccessTokenAsync()
    {
        var response = await SignInAsync("ann-google-token");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await JsonAsync(response)).GetProperty("accessToken").GetString()!;
    }

    private HttpRequestMessage Authorized(HttpMethod method, string url, string token, object? body = null)
    {
        var request = new HttpRequestMessage(method, url) { Content = body is null ? null : JsonContent.Create(body) };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return request;
    }

    [Fact]
    public async Task Signing_in_with_a_google_token_gives_an_access_token_and_the_profile()
    {
        var response = await SignInAsync("ann-google-token");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await JsonAsync(response);
        Assert.False(string.IsNullOrWhiteSpace(json.GetProperty("accessToken").GetString()));
        Assert.True(json.GetProperty("expiresAt").GetDateTimeOffset() > DateTimeOffset.UtcNow);
        var user = json.GetProperty("user");
        Assert.Equal("Ann Smith", user.GetProperty("name").GetString());
        Assert.Equal("Ann Smith", user.GetProperty("nickname").GetString());
    }

    [Fact]
    public async Task The_profile_does_not_reveal_the_email()
    {
        var json = await JsonAsync(await SignInAsync("ann-google-token"));

        Assert.False(json.GetProperty("user").TryGetProperty("email", out _));
    }

    [Fact]
    public async Task Signing_in_twice_is_the_same_user()
    {
        var first = (await JsonAsync(await SignInAsync("ann-google-token"))).GetProperty("user").GetProperty("id").GetInt32();
        var second = (await JsonAsync(await SignInAsync("ann-google-token"))).GetProperty("user").GetProperty("id").GetInt32();

        Assert.Equal(first, second);
    }

    [Fact]
    public async Task A_token_google_does_not_vouch_for_is_unauthorized()
    {
        var response = await SignInAsync("forged-token");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Signing_in_without_a_token_is_a_bad_request()
    {
        var response = await SignInAsync("");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task The_access_token_opens_the_players_own_profile()
    {
        var token = await AccessTokenAsync();

        var response = await _client.SendAsync(Authorized(HttpMethod.Get, "/api/me", token));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Ann Smith", (await JsonAsync(response)).GetProperty("nickname").GetString());
    }

    [Fact]
    public async Task The_profile_needs_an_access_token()
    {
        var response = await _client.GetAsync("/api/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("not-a-token")]
    [InlineData("ann-google-token")] // a Google ID token is not the app's access token
    public async Task Anything_but_the_apps_own_access_token_is_unauthorized(string token)
    {
        var response = await _client.SendAsync(Authorized(HttpMethod.Get, "/api/me", token));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task A_token_signed_with_another_key_is_unauthorized()
    {
        var token = await AccessTokenAsync();
        var parts = token.Split('.');
        var forged = $"{parts[0]}.{parts[1]}.{Convert.ToBase64String(new byte[32]).TrimEnd('=').Replace('+', '-').Replace('/', '_')}";

        var response = await _client.SendAsync(Authorized(HttpMethod.Get, "/api/me", forged));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task A_player_can_change_their_nickname()
    {
        var token = await AccessTokenAsync();

        var response = await _client.SendAsync(Authorized(HttpMethod.Put, "/api/me/nickname", token, new { nickname = "Speedy" }));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Speedy", (await JsonAsync(response)).GetProperty("nickname").GetString());
        var profile = await _client.SendAsync(Authorized(HttpMethod.Get, "/api/me", token));
        Assert.Equal("Speedy", (await JsonAsync(profile)).GetProperty("nickname").GetString());
    }

    [Fact]
    public async Task The_chosen_nickname_survives_signing_in_again()
    {
        var token = await AccessTokenAsync();
        await _client.SendAsync(Authorized(HttpMethod.Put, "/api/me/nickname", token, new { nickname = "Speedy" }));

        var json = await JsonAsync(await SignInAsync("ann-google-token"));

        Assert.Equal("Speedy", json.GetProperty("user").GetProperty("nickname").GetString());
    }

    [Fact]
    public async Task An_unusable_nickname_is_a_bad_request_with_a_reason()
    {
        var token = await AccessTokenAsync();

        var response = await _client.SendAsync(Authorized(HttpMethod.Put, "/api/me/nickname", token, new { nickname = "x" }));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.False(string.IsNullOrWhiteSpace((await JsonAsync(response)).GetProperty("detail").GetString()));
    }

    [Fact]
    public async Task Changing_the_nickname_needs_an_access_token()
    {
        var response = await _client.PutAsJsonAsync("/api/me/nickname", new { nickname = "Speedy" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Tracks_stay_open_to_anonymous_players()
    {
        var response = await _client.GetAsync("/api/tracks");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
