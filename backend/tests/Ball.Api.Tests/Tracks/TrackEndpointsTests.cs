using System.Net;
using System.Text.Json;
using Ball.Domain.Tracks;

namespace Ball.Api.Tests.Tracks;

public class TrackEndpointsTests : IDisposable
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);
    private readonly BallApiFactory _factory = new();

    public void Dispose() => _factory.Dispose();

    private static Track Published(string name, string definition)
    {
        var track = Track.Create(name, definition, Now);
        track.Publish(Now);
        return track;
    }

    private async Task<JsonElement> GetJsonAsync(string url)
    {
        var response = await _factory.CreateClient().GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
    }

    [Fact]
    public async Task Listing_with_no_tracks_returns_an_empty_array()
    {
        var json = await GetJsonAsync("/api/tracks");

        Assert.Equal(0, json.GetArrayLength());
    }

    [Fact]
    public async Task Listing_returns_tracks_sorted_by_name()
    {
        await _factory.SeedAsync(
            Published("Ring", "{}"),
            Published("Oval", "{}"));

        var json = await GetJsonAsync("/api/tracks");

        Assert.Equal(["Oval", "Ring"], json.EnumerateArray().Select(t => t.GetProperty("name").GetString()));
    }

    [Fact]
    public async Task Listing_gives_id_name_and_update_time_but_not_the_heavy_definition()
    {
        await _factory.SeedAsync(Published("Oval", """{"gates":[]}"""));

        var entry = Assert.Single((await GetJsonAsync("/api/tracks")).EnumerateArray());

        Assert.Equal(["id", "name", "updatedAt"], entry.EnumerateObject().Select(p => p.Name).Order());
        Assert.Equal(Now, entry.GetProperty("updatedAt").GetDateTimeOffset());
    }

    [Fact]
    public async Task A_track_is_returned_by_id_with_its_definition()
    {
        await _factory.SeedAsync(Published("Oval", """{"gates":[]}"""));
        var id = (await GetJsonAsync("/api/tracks"))[0].GetProperty("id").GetInt32();

        var track = await GetJsonAsync($"/api/tracks/{id}");

        Assert.Equal(id, track.GetProperty("id").GetInt32());
        Assert.Equal("Oval", track.GetProperty("name").GetString());
        Assert.Equal("""{"gates":[]}""", track.GetProperty("definition").GetString());
        Assert.Equal(Now, track.GetProperty("createdAt").GetDateTimeOffset());
        Assert.Equal(Now, track.GetProperty("updatedAt").GetDateTimeOffset());
    }

    [Fact]
    public async Task An_unknown_track_id_is_not_found()
    {
        var response = await _factory.CreateClient().GetAsync("/api/tracks/999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Two_tracks_cannot_share_a_name()
    {
        await _factory.SeedAsync(Track.Create("Oval", "{}", Now));

        await Assert.ThrowsAnyAsync<Exception>(() => _factory.SeedAsync(Track.Create("Oval", "{}", Now)));
    }

    [Fact]
    public async Task Players_do_not_see_tracks_that_were_never_published()
    {
        await _factory.SeedAsync(Track.Create("Draft", "{}", Now), Published("Oval", "{}"));

        var json = await GetJsonAsync("/api/tracks");

        Assert.Equal(["Oval"], json.EnumerateArray().Select(t => t.GetProperty("name").GetString()));
    }

    [Fact]
    public async Task An_unpublished_track_cannot_be_fetched_by_players()
    {
        var draft = Track.Create("Draft", "{}", Now);
        await _factory.SeedAsync(draft);

        var response = await _factory.CreateClient().GetAsync($"/api/tracks/{draft.Id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Players_get_the_published_version_even_after_later_edits()
    {
        var track = Published("Oval", """{"v":1}""");
        track.Update("Oval", """{"v":2}""", Now.AddHours(1));
        await _factory.SeedAsync(track);

        var json = await GetJsonAsync($"/api/tracks/{track.Id}");

        Assert.Equal("""{"v":1}""", json.GetProperty("definition").GetString());
        Assert.Equal(Now, json.GetProperty("updatedAt").GetDateTimeOffset());
    }
}
