using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Ball.Api.Tests.Tracks;

/// <summary>The editor's track endpoints: create, update, publish, list and open tracks (drafts included).</summary>
public class AdminTrackEndpointsTests : IDisposable
{
    private const string Url = "/api/admin/tracks";
    private const string Definition = """{"name":"Oval","gates":[]}""";
    private const string OtherDefinition = """{"name":"Oval","gates":[{"x":1}]}""";
    private readonly BallApiFactory _factory = new();
    private readonly HttpClient _client;

    public AdminTrackEndpointsTests() => _client = _factory.CreateClient();

    public void Dispose() => _factory.Dispose();

    private static async Task<JsonElement> JsonOf(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;

    private async Task<int> CreateAsync(string name, string definition = Definition)
    {
        var response = await _client.PostAsJsonAsync(Url, new { name, definition });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await JsonOf(response)).GetProperty("id").GetInt32();
    }

    [Fact]
    public async Task Creating_a_track_returns_it_as_an_unpublished_draft_with_its_location()
    {
        var response = await _client.PostAsJsonAsync(Url, new { name = "Oval", definition = Definition });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var json = await JsonOf(response);
        var id = json.GetProperty("id").GetInt32();
        Assert.Equal($"{Url}/{id}", response.Headers.Location?.ToString());
        Assert.Equal("Oval", json.GetProperty("name").GetString());
        Assert.Equal(Definition, json.GetProperty("definition").GetString());
        Assert.False(json.GetProperty("isPublished").GetBoolean());
    }

    [Fact]
    public async Task A_created_track_can_be_opened_again()
    {
        var id = await CreateAsync("Oval");

        var json = await JsonOf(await _client.GetAsync($"{Url}/{id}"));

        Assert.Equal(Definition, json.GetProperty("definition").GetString());
    }

    [Fact]
    public async Task A_second_track_with_the_same_name_is_a_conflict()
    {
        await CreateAsync("Oval");

        var response = await _client.PostAsJsonAsync(Url, new { name = "Oval", definition = Definition });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Theory]
    [InlineData("", Definition)]
    [InlineData("Oval", "not json")]
    public async Task An_invalid_track_is_a_bad_request(string name, string definition)
    {
        var response = await _client.PostAsJsonAsync(Url, new { name, definition });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task The_admin_list_includes_drafts_and_says_which_are_published()
    {
        var oval = await CreateAsync("Oval");
        await CreateAsync("Ring");
        await _client.PostAsync($"{Url}/{oval}/publish", null);

        var json = await JsonOf(await _client.GetAsync(Url));

        Assert.Equal(
            [("Oval", true), ("Ring", false)],
            json.EnumerateArray().Select(t => (t.GetProperty("name").GetString(), t.GetProperty("isPublished").GetBoolean())));
    }

    [Fact]
    public async Task Updating_replaces_name_and_definition()
    {
        var id = await CreateAsync("Oval");

        var response = await _client.PutAsJsonAsync($"{Url}/{id}", new { name = "Big Oval", definition = OtherDefinition });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await JsonOf(await _client.GetAsync($"{Url}/{id}"));
        Assert.Equal("Big Oval", json.GetProperty("name").GetString());
        Assert.Equal(OtherDefinition, json.GetProperty("definition").GetString());
    }

    [Fact]
    public async Task Updating_to_another_tracks_name_is_a_conflict()
    {
        await CreateAsync("Ring");
        var id = await CreateAsync("Oval");

        var response = await _client.PutAsJsonAsync($"{Url}/{id}", new { name = "Ring", definition = Definition });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Updating_or_publishing_an_unknown_track_is_not_found()
    {
        var update = await _client.PutAsJsonAsync($"{Url}/999", new { name = "Oval", definition = Definition });
        var publish = await _client.PostAsync($"{Url}/999/publish", null);

        Assert.Equal(HttpStatusCode.NotFound, update.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, publish.StatusCode);
    }

    [Fact]
    public async Task Opening_an_unknown_track_is_not_found()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"{Url}/999")).StatusCode);
    }

    [Fact]
    public async Task Players_get_a_track_only_once_it_is_published_and_then_the_published_version()
    {
        var id = await CreateAsync("Oval");
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/tracks/{id}")).StatusCode);

        var publish = await _client.PostAsync($"{Url}/{id}/publish", null);
        Assert.Equal(HttpStatusCode.OK, publish.StatusCode);
        Assert.True((await JsonOf(publish)).GetProperty("isPublished").GetBoolean());

        await _client.PutAsJsonAsync($"{Url}/{id}", new { name = "Oval", definition = OtherDefinition });
        var played = await JsonOf(await _client.GetAsync($"/api/tracks/{id}"));
        Assert.Equal(Definition, played.GetProperty("definition").GetString());
    }
}
