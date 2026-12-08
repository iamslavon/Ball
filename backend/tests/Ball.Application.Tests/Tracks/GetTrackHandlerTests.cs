using Ball.Application.Tracks;
using Ball.Domain.Tracks;

namespace Ball.Application.Tests.Tracks;

public class GetTrackHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);

    private readonly InMemoryTrackRepository _repository = new();

    private static Track Published(string name, string definition)
    {
        var track = Track.Create(name, definition, Now);
        track.Publish(Now);
        return track;
    }
    private GetTrackHandler Handler => new(_repository);

    [Fact]
    public async Task An_existing_track_is_returned_with_its_full_definition()
    {
        var id = _repository.Seed(Published("Oval", """{"gates":[]}"""));

        var track = await Handler.HandleAsync(id, CancellationToken.None);

        Assert.Equal(new TrackDetails(id, "Oval", """{"gates":[]}""", Now, Now), track);
    }

    [Fact]
    public async Task An_unknown_id_gives_nothing()
    {
        _repository.Seed(Published("Oval", "{}"));

        var track = await Handler.HandleAsync(42, CancellationToken.None);

        Assert.Null(track);
    }
}
