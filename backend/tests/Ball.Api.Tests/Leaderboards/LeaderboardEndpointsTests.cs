using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Ball.Application.Auth;
using Ball.Domain.Tracks;

namespace Ball.Api.Tests.Leaderboards;

public class LeaderboardEndpointsTests : IDisposable
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private readonly BallApiFactory _factory = new();
    private readonly HttpClient _client;

    public LeaderboardEndpointsTests()
    {
        _factory.Google.Accept("ann", new GoogleIdentity("google-ann", "Ann", null));
        _factory.Google.Accept("bob", new GoogleIdentity("google-bob", "Bob", null));
        _client = _factory.CreateClient();
    }

    public void Dispose() => _factory.Dispose();

    private async Task<int> PublishedTrackAsync(string name = "Oval")
    {
        var track = Track.Create(name, "{}", Now);
        track.Publish(Now);
        await _factory.SeedAsync(track);
        return track.Id;
    }

    private async Task<string> SignInAsync(string googleToken)
    {
        var response = await _client.PostAsJsonAsync("/api/auth/google", new { idToken = googleToken });
        return (await JsonAsync(response)).GetProperty("accessToken").GetString()!;
    }

    private Task<HttpResponseMessage> SendAsync(HttpMethod method, string url, string? token, object? body = null)
    {
        var request = new HttpRequestMessage(method, url) { Content = body is null ? null : JsonContent.Create(body) };
        if (token is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return _client.SendAsync(request);
    }

    private Task<HttpResponseMessage> SubmitAsync(string? token, int trackId, int timeMs) =>
        SendAsync(HttpMethod.Post, $"/api/leaderboards/{trackId}/me", token, new { timeMs });

    private static async Task<JsonElement> JsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;

    [Fact]
    public async Task A_finished_race_becomes_the_players_best_time_on_the_track()
    {
        var trackId = await PublishedTrackAsync();
        var token = await SignInAsync("ann");

        var response = await SubmitAsync(token, trackId, 61_234);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await JsonAsync(response);
        Assert.True(json.GetProperty("improved").GetBoolean());
        Assert.Equal(61_234, json.GetProperty("trackTime").GetProperty("timeMs").GetInt32());
        var best = await JsonAsync(await SendAsync(HttpMethod.Get, $"/api/leaderboards/{trackId}/me", token));
        Assert.Equal(trackId, best.GetProperty("trackId").GetInt32());
        Assert.Equal(61_234, best.GetProperty("timeMs").GetInt32());
    }

    [Fact]
    public async Task Only_the_best_time_is_kept()
    {
        var trackId = await PublishedTrackAsync();
        var token = await SignInAsync("ann");

        await SubmitAsync(token, trackId, 61_234);
        var slower = await JsonAsync(await SubmitAsync(token, trackId, 70_000));
        var faster = await JsonAsync(await SubmitAsync(token, trackId, 59_000));
        var slowerAgain = await JsonAsync(await SubmitAsync(token, trackId, 60_000));

        Assert.False(slower.GetProperty("improved").GetBoolean());
        Assert.Equal(61_234, slower.GetProperty("trackTime").GetProperty("timeMs").GetInt32());
        Assert.True(faster.GetProperty("improved").GetBoolean());
        Assert.False(slowerAgain.GetProperty("improved").GetBoolean());
        var best = await JsonAsync(await SendAsync(HttpMethod.Get, $"/api/leaderboards/{trackId}/me", token));
        Assert.Equal(59_000, best.GetProperty("timeMs").GetInt32());
    }

    [Fact]
    public async Task Best_times_are_per_player_and_per_track()
    {
        var oval = await PublishedTrackAsync("Oval");
        var ring = await PublishedTrackAsync("Ring");
        var ann = await SignInAsync("ann");
        var bob = await SignInAsync("bob");

        await SubmitAsync(ann, oval, 50_000);
        await SubmitAsync(bob, oval, 60_000);
        await SubmitAsync(ann, ring, 70_000);

        Assert.Equal(60_000, (await JsonAsync(await SendAsync(HttpMethod.Get, $"/api/leaderboards/{oval}/me", bob))).GetProperty("timeMs").GetInt32());
        Assert.Equal(70_000, (await JsonAsync(await SendAsync(HttpMethod.Get, $"/api/leaderboards/{ring}/me", ann))).GetProperty("timeMs").GetInt32());
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(HttpMethod.Get, $"/api/leaderboards/{ring}/me", bob)).StatusCode);
    }

    [Fact]
    public async Task A_player_gets_all_their_best_times_at_once()
    {
        var oval = await PublishedTrackAsync("Oval");
        var ring = await PublishedTrackAsync("Ring");
        await PublishedTrackAsync("Unplayed");
        var ann = await SignInAsync("ann");
        var bob = await SignInAsync("bob");

        await SubmitAsync(ann, oval, 50_000);
        await SubmitAsync(ann, ring, 70_000);
        await SubmitAsync(bob, oval, 40_000);

        var response = await SendAsync(HttpMethod.Get, "/api/leaderboards/me", ann);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var times = (await JsonAsync(response)).EnumerateArray()
            .Select(t => (t.GetProperty("trackId").GetInt32(), t.GetProperty("timeMs").GetInt32()))
            .ToList();
        Assert.Equal([(oval, 50_000), (ring, 70_000)], times);
    }

    [Fact]
    public async Task A_player_without_finishes_gets_an_empty_list()
    {
        await PublishedTrackAsync();
        var token = await SignInAsync("ann");

        var response = await SendAsync(HttpMethod.Get, "/api/leaderboards/me", token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(0, (await JsonAsync(response)).GetArrayLength());
    }

    [Fact]
    public async Task Without_a_finish_there_is_no_best_time()
    {
        var trackId = await PublishedTrackAsync();
        var token = await SignInAsync("ann");

        var response = await SendAsync(HttpMethod.Get, $"/api/leaderboards/{trackId}/me", token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Anonymous_players_cannot_save_or_read_best_times()
    {
        var trackId = await PublishedTrackAsync();

        Assert.Equal(HttpStatusCode.Unauthorized, (await SubmitAsync(null, trackId, 61_234)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(HttpMethod.Get, $"/api/leaderboards/{trackId}/me", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(HttpMethod.Get, "/api/leaderboards/me", null)).StatusCode);
    }

    [Fact]
    public async Task A_time_on_an_unknown_or_unpublished_track_is_not_found()
    {
        var draft = Track.Create("Draft", "{}", Now);
        await _factory.SeedAsync(draft);
        var token = await SignInAsync("ann");

        Assert.Equal(HttpStatusCode.NotFound, (await SubmitAsync(token, 999, 61_234)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SubmitAsync(token, draft.Id, 61_234)).StatusCode);
    }

    [Fact]
    public async Task A_time_that_is_not_positive_is_a_bad_request()
    {
        var trackId = await PublishedTrackAsync();
        var token = await SignInAsync("ann");

        var response = await SubmitAsync(token, trackId, 0);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
