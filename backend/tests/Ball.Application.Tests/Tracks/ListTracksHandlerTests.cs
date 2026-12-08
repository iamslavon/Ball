using Ball.Application.Tracks;
using Ball.Domain.Tracks;

namespace Ball.Application.Tests.Tracks;

public class ListTracksHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);

    private readonly InMemoryTrackRepository _repository = new();

    private static Track Published(string name, string definition)
    {
        var track = Track.Create(name, definition, Now);
        track.Publish(Now);
        return track;
    }
    private ListTracksHandler Handler => new(_repository);

    [Fact]
    public async Task No_tracks_gives_an_empty_list()
    {
        var result = await Handler.HandleAsync(CancellationToken.None);

        Assert.Empty(result);
    }

    [Fact]
    public async Task Tracks_are_listed_alphabetically_by_name()
    {
        _repository.Seed(Published("Ring", "{}"));
        _repository.Seed(Published("Grand Tour", "{}"));
        _repository.Seed(Published("Oval", "{}"));

        var result = await Handler.HandleAsync(CancellationToken.None);

        Assert.Equal(["Grand Tour", "Oval", "Ring"], result.Select(t => t.Name));
    }

    [Fact]
    public async Task Alphabetical_order_ignores_letter_case()
    {
        _repository.Seed(Published("oval", "{}"));
        _repository.Seed(Published("Hairpins", "{}"));

        var result = await Handler.HandleAsync(CancellationToken.None);

        Assert.Equal(["Hairpins", "oval"], result.Select(t => t.Name));
    }

    [Fact]
    public async Task Each_entry_identifies_the_track_and_when_it_last_changed()
    {
        var id = _repository.Seed(Published("Oval", "{}"));

        var entry = Assert.Single(await Handler.HandleAsync(CancellationToken.None));

        Assert.Equal(new TrackSummary(id, "Oval", Now), entry);
    }
}
